package es.dagarin.atalaya

import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.concurrent.thread

/** Widgets de la pantalla de inicio: guardan los últimos datos y los pintan según el tamaño. */
object Widgets {
    private const val FILE = "atalaya_widget"
    private const val JOB_ID = 100
    private const val PERIOD_MS = 15 * 60 * 1000L

    private fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    private fun ids(ctx: Context): IntArray =
        AppWidgetManager.getInstance(ctx).getAppWidgetIds(ComponentName(ctx, AtalayaWidget::class.java))

    fun lastOkAt(ctx: Context): Long = prefs(ctx).getLong("at", 0)

    fun lastBrand(ctx: Context): String = data(ctx)?.brand ?: "PVEMon"

    private fun data(ctx: Context): WidgetData? = prefs(ctx).getString("json", null)?.let { WidgetData.parse(it) }

    /** Pide los datos (bloquea: llamar fuera del hilo principal), los guarda y repinta. */
    fun refresh(ctx: Context): WidgetResult? {
        val store = Store(ctx)
        val url = store.url
        val token = store.token
        if (url.isNullOrBlank() || token.isNullOrBlank()) { render(ctx); return null }
        val lang = if (Locale.getDefault().language == "es") "es" else "en"
        val r = Api.widget(url, token, lang)
        val e = prefs(ctx).edit()
        when (r) {
            is WidgetResult.Ok -> e.putString("json", r.json).putLong("at", System.currentTimeMillis()).remove("problem")
            WidgetResult.Unauthorized -> e.remove("json").remove("at").putString("problem", "auth")
            WidgetResult.OldServer -> e.putString("problem", "old")
            else -> Unit // sin conexión: se mantienen los últimos datos
        }
        e.commit()
        render(ctx)
        return r
    }

    fun refreshAsync(ctx: Context) {
        if (ids(ctx).isEmpty()) return
        schedule(ctx)
        thread { runCatching { refresh(ctx) } }
    }

    /** Al emparejar con otro servidor o código: fuera los datos anteriores. */
    fun reset(ctx: Context) {
        prefs(ctx).edit().clear().commit()
        render(ctx)
    }

    /** Sin condición de red a propósito: también sin conexión hay que repintar para que la hora pase a rojo. */
    fun schedule(ctx: Context) {
        val js = ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as JobScheduler
        if (js.getPendingJob(JOB_ID) != null) return
        js.schedule(
            JobInfo.Builder(JOB_ID, ComponentName(ctx, WidgetJob::class.java))
                .setPeriodic(PERIOD_MS)
                .setPersisted(true)
                .build(),
        )
    }

    fun cancel(ctx: Context) {
        (ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as JobScheduler).cancel(JOB_ID)
    }

    fun render(ctx: Context) {
        val mgr = AppWidgetManager.getInstance(ctx)
        ids(ctx).forEach { id -> mgr.updateAppWidget(id, views(ctx, mgr.getAppWidgetOptions(id))) }
    }

    private fun time(at: Long): String {
        val a = Calendar.getInstance().apply { timeInMillis = at }
        val b = Calendar.getInstance()
        val today = a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)
        return SimpleDateFormat(if (today) "HH:mm" else "d/M HH:mm", Locale.getDefault()).format(Date(at))
    }

    /** Tamaños (dp) para los que se entrega un diseño. Android admite 16 como máximo. */
    private val WIDTHS = listOf(100, 220)
    private val HEIGHTS = listOf(100, 150, 220, 260, 310, 370, 430)

    /**
     * En Android 12 o superior se entregan todos los diseños a la vez y el lanzador pinta el que cabe en el hueco real:
     * no depende de las medidas que avise el móvil (en algunos no cambian al redimensionar).
     */
    private fun views(ctx: Context, opts: Bundle): RemoteViews {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return RemoteViews(
                WIDTHS.flatMap { w -> HEIGHTS.map { h -> SizeF(w.toFloat(), h.toFloat()) to views(ctx, w, h) } }.toMap(),
            )
        }
        // Antes de Android 12 — en vertical el ancho real es el «mínimo» y el alto el «máximo»
        val w = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 160).coerceAtLeast(100)
        val h = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180).coerceAtLeast(100)
        return views(ctx, w, h)
    }

    private fun views(ctx: Context, w: Int, h: Int): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget)
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

        v.setOnClickPendingIntent(
            R.id.w_root,
            PendingIntent.getActivity(ctx, 1, Intent(ctx, MainActivity::class.java), flags),
        )
        v.setOnClickPendingIntent(
            R.id.w_refresh,
            PendingIntent.getActivity(
                ctx, 2,
                Intent(ctx, RefreshActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK),
                flags,
            ),
        )

        val d = data(ctx)
        val at = lastOkAt(ctx)
        val problem = prefs(ctx).getString("problem", null)
        val stale = at > 0 && WidgetData.isStale(at, System.currentTimeMillis())
        v.setTextViewText(R.id.w_title, d?.brand ?: "Atalaya")
        v.setTextViewText(R.id.w_time, if (at > 0) time(at) else "")
        v.setTextColor(R.id.w_time, ctx.getColor(if (stale) R.color.w_crit else R.color.w_muted))
        v.setInt(R.id.w_refresh, "setBackgroundResource", if (stale) R.drawable.w_round_bad else R.drawable.w_round)
        v.setInt(R.id.w_refresh, "setColorFilter", ctx.getColor(if (stale) R.color.w_crit else R.color.w_muted))
        v.removeAllViews(R.id.w_body)

        val message = when {
            !Store(ctx).configured -> ctx.getString(R.string.w_not_configured)
            problem == "auth" -> ctx.getString(R.string.err_unauthorized_title)
            d == null && problem == "old" -> ctx.getString(R.string.w_old_server)
            d == null -> ctx.getString(R.string.w_no_data)
            else -> null
        }
        v.setViewVisibility(R.id.w_message, if (message != null) View.VISIBLE else View.GONE)
        v.setViewVisibility(R.id.w_body, if (message != null) View.GONE else View.VISIBLE)
        if (message != null) v.setTextViewText(R.id.w_message, message)
        if (d != null && message == null) body(ctx, v, d, w, h)
        return v
    }

    private class Counter(val label: String, val value: String, val sub: String, val color: Int)

    private fun body(ctx: Context, v: RemoteViews, d: WidgetData, w: Int, h: Int) {
        val pkg = ctx.packageName
        val ok = R.color.w_ok
        val warn = R.color.w_warn
        val crit = R.color.w_crit

        val counters = mutableListOf<Counter>()
        d.nodes?.let { n ->
            val sub = d.guests?.let { ctx.getString(R.string.w_guests, it.up, it.total) } ?: ""
            counters += Counter(ctx.getString(R.string.w_nodes), "${n.up}/${n.total}", sub, if (n.up == n.total) ok else crit)
        }
        counters += Counter(
            ctx.getString(R.string.w_backups),
            "${d.backupsOk}/${d.backupsTotal}",
            if (d.backupsBad > 0) ctx.getString(R.string.w_with_error, d.backupsBad) else "",
            if (d.backupsBad > 0) warn else ok,
        )
        counters += Counter(
            ctx.getString(R.string.w_alerts),
            d.alertsTotal.toString(),
            ctx.getString(R.string.w_active),
            if (d.alertsTotal > 0) crit else ok,
        )

        val plan = WidgetPlan.of(w, h, d.nodeList.size, d.badList.size, d.alertList.size, d.nodes != null)

        if (plan.wide) {
            val row = RemoteViews(pkg, if (plan.fill) R.layout.widget_boxes_fill else R.layout.widget_boxes)
            counters.forEach { c ->
                val box = RemoteViews(pkg, R.layout.widget_box)
                box.setTextViewText(R.id.b_value, c.value)
                box.setTextColor(R.id.b_value, ctx.getColor(c.color))
                box.setTextViewText(R.id.b_label, c.label)
                box.setTextViewText(R.id.b_sub, c.sub)
                box.setViewVisibility(R.id.b_sub, if (plan.fill && h >= 140 && c.sub.isNotEmpty()) View.VISIBLE else View.GONE)
                row.addView(R.id.boxes, box)
            }
            v.addView(R.id.w_body, row)
        } else {
            counters.forEach { c ->
                val row = RemoteViews(pkg, R.layout.widget_row)
                row.setTextViewText(R.id.r_label, c.label)
                row.setTextViewText(R.id.r_value, c.value)
                row.setTextColor(R.id.r_value, ctx.getColor(c.color))
                v.addView(R.id.w_body, row)
            }
        }

        fun title(res: Int) {
            val t = RemoteViews(pkg, R.layout.widget_section)
            t.setTextViewText(R.id.s_title, ctx.getString(res))
            v.addView(R.id.w_body, t)
        }

        fun line(text: String, color: Int) {
            val l = RemoteViews(pkg, R.layout.widget_line)
            l.setTextViewText(R.id.l_text, text)
            l.setTextColor(R.id.l_dot, ctx.getColor(color))
            v.addView(R.id.w_body, l)
        }

        if (plan.nodes > 0) {
            title(R.string.w_nodes)
            d.nodeList.take(plan.nodes).forEach { n ->
                val row = RemoteViews(pkg, R.layout.widget_node)
                row.setTextViewText(R.id.n_name, n.name)
                val cpu = n.cpu?.toString() ?: "–"
                val mem = n.mem?.toString() ?: "–"
                val info = when {
                    !n.up -> ctx.getString(R.string.w_off)
                    plan.wide -> "CPU $cpu % · RAM $mem %"
                    else -> "$cpu · $mem %"
                }
                row.setTextViewText(R.id.n_info, info)
                row.setTextColor(R.id.n_info, ctx.getColor(if (n.up) R.color.w_muted else crit))
                row.setProgressBar(R.id.n_bar, 100, if (n.up) n.cpu ?: 0 else 0, false)
                v.addView(R.id.w_body, row)
            }
        }
        if (plan.backups > 0) {
            title(R.string.w_bad_backups)
            d.badList.take(plan.backups).forEach { b ->
                val last = b.lastOkAt?.let { " · " + time(it * 1000) } ?: ""
                line(b.name + last, if (b.state == "error") crit else warn)
            }
        }
        if (plan.alerts > 0) {
            title(R.string.w_alerts)
            d.alertList.take(plan.alerts).forEach { a -> line("${a.where}: ${a.title}", if (a.critical) crit else warn) }
        }
    }
}

class AtalayaWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        Widgets.schedule(context)
        Widgets.render(context)
        val pending = goAsync()
        thread {
            try { Widgets.refresh(context.applicationContext) } finally { pending.finish() }
        }
    }

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
        Widgets.render(context)
    }

    override fun onDisabled(context: Context) {
        Widgets.cancel(context)
    }
}

class WidgetJob : JobService() {
    override fun onStartJob(params: JobParameters): Boolean {
        thread {
            runCatching { Widgets.refresh(applicationContext) }
            jobFinished(params, false)
        }
        return true
    }

    override fun onStopJob(params: JobParameters) = false
}
