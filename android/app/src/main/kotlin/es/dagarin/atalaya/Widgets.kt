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
import android.util.TypedValue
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
    /** El tamaño de letra de cada widget va aparte: no se borra al emparejar de nuevo. */
    private const val SIZES_FILE = "atalaya_widget_size"
    private const val JOB_ID = 100
    private const val PERIOD_MS = 15 * 60 * 1000L

    private fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    private fun ids(ctx: Context): IntArray =
        AppWidgetManager.getInstance(ctx).getAppWidgetIds(ComponentName(ctx, AtalayaWidget::class.java))

    private fun sizes(ctx: Context): SharedPreferences = ctx.getSharedPreferences(SIZES_FILE, Context.MODE_PRIVATE)

    /** Los widgets que ya estaban puestos antes de poder elegir salen con letra grande. */
    fun size(ctx: Context, id: Int): TextSize =
        sizes(ctx).getString("$id", null)?.let { n -> TextSize.entries.firstOrNull { it.name == n } } ?: TextSize.LARGE

    fun setSize(ctx: Context, id: Int, size: TextSize) {
        sizes(ctx).edit().putString("$id", size.name).commit()
    }

    fun forget(ctx: Context, gone: IntArray) {
        sizes(ctx).edit().apply { gone.forEach { remove("$it") } }.apply()
    }

    fun isOurs(ctx: Context, id: Int): Boolean =
        AppWidgetManager.getInstance(ctx).getAppWidgetInfo(id)?.provider == ComponentName(ctx, AtalayaWidget::class.java)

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

    /** Con [busy] el botón ↻ se cambia por un círculo girando mientras se piden los datos. */
    fun render(ctx: Context, busy: Boolean = false) {
        val mgr = AppWidgetManager.getInstance(ctx)
        ids(ctx).forEach { id -> mgr.updateAppWidget(id, views(ctx, mgr.getAppWidgetOptions(id), size(ctx, id), busy)) }
    }

    fun time(at: Long): String {
        val a = Calendar.getInstance().apply { timeInMillis = at }
        val b = Calendar.getInstance()
        val today = a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)
        return SimpleDateFormat(if (today) "HH:mm" else "d/M HH:mm", Locale.getDefault()).format(Date(at))
    }

    /**
     * Tamaños (dp) para los que se entrega un diseño: ancho y altos. Android admite 16 como máximo y elige,
     * entre los que caben, el que más se parece al hueco real.
     */
    private val SIZES = listOf(
        100 to listOf(100),
        160 to listOf(100, 220, 340),
        220 to listOf(440),
        270 to listOf(100, 220, 300, 380, 460),
        360 to listOf(220, 380, 490),
        450 to listOf(440, 490, 560),
    )

    /**
     * En Android 12 o superior se entregan todos los diseños a la vez y el lanzador pinta el que cabe en el hueco real:
     * no depende de las medidas que avise el móvil (en algunos no cambian al redimensionar).
     */
    private fun views(ctx: Context, opts: Bundle, size: TextSize, busy: Boolean): RemoteViews {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return RemoteViews(
                SIZES.flatMap { (w, hs) -> hs.map { h -> SizeF(w.toFloat(), h.toFloat()) to views(ctx, w, h, size, busy) } }.toMap(),
            )
        }
        // Antes de Android 12 — en vertical el ancho real es el «mínimo» y el alto el «máximo»
        val w = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 160).coerceAtLeast(100)
        val h = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180).coerceAtLeast(100)
        return views(ctx, w, h, size, busy)
    }

    /**
     * Color de texto. Desde Android 12 se pasa el recurso y lo resuelve la pantalla de inicio, así cambia solo
     * al pasar de modo claro a oscuro; antes, se actualiza en el siguiente refresco.
     */
    private fun RemoteViews.color(ctx: Context, id: Int, res: Int) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) setColor(id, "setTextColor", res) else setTextColor(id, ctx.getColor(res))
    }

    private fun RemoteViews.text(id: Int, value: CharSequence, dp: Float) {
        setTextViewText(id, value)
        setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_DIP, dp)
    }

    private fun views(ctx: Context, w: Int, h: Int, size: TextSize, busy: Boolean): RemoteViews {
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
                Intent(ctx, RefreshActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION),
                flags,
            ),
        )

        val d = data(ctx)
        val at = lastOkAt(ctx)
        val problem = prefs(ctx).getString("problem", null)
        val stale = at > 0 && WidgetData.isStale(at, System.currentTimeMillis())
        // Cabecera: en los estrechos no cabe la hora y el icono va en pequeño
        val narrow = w < 220
        val density = ctx.resources.displayMetrics.density
        val pad = (12 * density).toInt()
        val side = ((if (narrow) 6 else 12) * density).toInt()
        v.setViewPadding(R.id.w_root, side, pad, side, pad)
        v.setViewVisibility(R.id.w_logo, if (narrow) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.w_logo_small, if (narrow && w >= 160) View.VISIBLE else View.GONE)
        v.text(R.id.w_title, d?.brand ?: "Atalaya", if (narrow) 20f else 22f)
        v.setTextViewText(R.id.w_time, if (at > 0) time(at) else "")
        v.setViewVisibility(R.id.w_time, if (w >= 270) View.VISIBLE else View.GONE)
        v.color(ctx, R.id.w_time, if (stale) R.color.wd_crit else R.color.wd_muted)
        v.setInt(R.id.w_refresh, "setBackgroundResource", if (stale) R.drawable.w_round_bad else R.drawable.w_round)
        v.setImageViewResource(R.id.w_refresh, if (stale) R.drawable.w_refresh_bad else R.drawable.w_refresh)
        v.setViewVisibility(R.id.w_refresh, if (busy) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.w_busy, if (busy) View.VISIBLE else View.GONE)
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
        if (d != null && message == null) body(ctx, v, d, w, h, size)
        return v
    }

    private class Counter(val label: String, val value: String, val sub: String, val color: Int)

    private fun body(ctx: Context, v: RemoteViews, d: WidgetData, w: Int, h: Int, size: TextSize) {
        val pkg = ctx.packageName
        val ok = R.color.wd_ok
        val warn = R.color.wd_warn
        val crit = R.color.wd_crit
        val text = size.body
        val small = text * 0.84f
        // En anchos medios el número y las etiquetas se ajustan para que no se corten
        val value = minOf(size.value, ((w - 24) / 3f - 8) / 2.8f)
        val metric = if (w < 340) minOf(small, 13f) else small

        val counters = mutableListOf<Counter>()
        d.nodes?.let { n ->
            counters += Counter(ctx.getString(R.string.w_nodes), "${n.up}/${n.total}", "", if (n.up == n.total) ok else crit)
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

        val guestsTotal = (d.guests?.total ?: 0) + (d.docker?.total ?: 0)
        val stoppedTotal = d.stopped.size
        val plan = WidgetPlan.of(
            w, h, size, d.nodeList.size, d.badList.size, d.alertList.size, stoppedTotal,
            d.nodes != null, guestsTotal > 0, value,
        )

        if (plan.wide) {
            val row = RemoteViews(pkg, if (plan.fill) R.layout.widget_boxes_fill else R.layout.widget_boxes)
            counters.forEach { c ->
                val box = RemoteViews(pkg, R.layout.widget_box)
                box.text(R.id.b_value, c.value, value)
                box.color(ctx, R.id.b_value, c.color)
                box.text(R.id.b_label, c.label, small)
                box.text(R.id.b_sub, c.sub, small)
                box.setViewVisibility(R.id.b_sub, if (plan.fill && h >= 180 && c.sub.isNotEmpty()) View.VISIBLE else View.GONE)
                row.addView(R.id.boxes, box)
            }
            v.addView(R.id.w_body, row)
        } else {
            counters.forEach { c ->
                val row = RemoteViews(pkg, R.layout.widget_row)
                row.text(R.id.r_label, c.label, text)
                row.text(R.id.r_value, c.value, text * 1.1f)
                row.color(ctx, R.id.r_value, c.color)
                v.addView(R.id.w_body, row)
            }
        }

        fun title(res: Int) {
            val t = RemoteViews(pkg, R.layout.widget_section)
            t.text(R.id.s_title, ctx.getString(res), text * 0.8f)
            v.addView(R.id.w_body, t)
        }

        fun line(value: String, color: Int) {
            val l = RemoteViews(pkg, R.layout.widget_line)
            l.text(R.id.l_text, value, text)
            l.color(ctx, R.id.l_dot, color)
            v.addView(R.id.w_body, l)
        }

        /** Barra normal o de aviso (80 % o más): se deja visible solo la que toca. */
        fun RemoteViews.bar(normal: Int, high: Int, value: Int) {
            setViewVisibility(normal, if (value >= 80) View.GONE else View.VISIBLE)
            setViewVisibility(high, if (value >= 80) View.VISIBLE else View.GONE)
            setProgressBar(normal, 100, value, false)
            setProgressBar(high, 100, value, false)
        }

        if (plan.nodes > 0) {
            title(R.string.w_nodes)
            d.nodeList.take(plan.nodes).forEach { n ->
                val row = RemoteViews(pkg, R.layout.widget_node)
                row.text(R.id.n_name, n.name, text)
                val temp = when {
                    !n.up -> ctx.getString(R.string.w_off)
                    n.temp != null -> "${n.temp} °C"
                    else -> ""
                }
                row.text(R.id.n_temp, temp, text)
                row.color(ctx, R.id.n_temp, if (n.up) R.color.wd_muted else crit)
                row.removeAllViews(R.id.n_metrics)
                if (n.up && plan.wide) {
                    listOf("CPU" to n.cpu, "RAM" to n.mem, ctx.getString(R.string.w_disk) to n.disk).forEach { (label, value) ->
                        if (value != null) {
                            val m = RemoteViews(pkg, R.layout.widget_metric)
                            m.text(R.id.m_label, label, metric)
                            m.text(R.id.m_value, "$value %", metric)
                            m.bar(R.id.m_bar, R.id.m_bar_warn, value)
                            row.addView(R.id.n_metrics, m)
                        }
                    }
                } else if (n.up) {
                    row.setViewVisibility(R.id.n_info, View.VISIBLE)
                    row.text(R.id.n_info, "${n.cpu ?: "–"} · ${n.mem ?: "–"} %", small)
                    row.bar(R.id.n_bar, R.id.n_bar_warn, n.cpu ?: 0)
                }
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
        if (plan.guests) {
            title(R.string.w_section_guests)
            val row = RemoteViews(pkg, R.layout.widget_counts)
            fun count(label: Int, value: Int, c: WidgetData.Count?, name: String) {
                val visible = if (c != null && c.total > 0) View.VISIBLE else View.GONE
                row.setViewVisibility(label, visible)
                row.setViewVisibility(value, visible)
                if (c == null) return
                row.text(label, name, text)
                row.text(value, "${c.up}/${c.total}", text)
                row.color(ctx, value, if (c.up == c.total) ok else crit)
            }
            count(R.id.c_vm_label, R.id.c_vm, d.guests, ctx.getString(R.string.w_vms))
            count(R.id.c_dk_label, R.id.c_dk, d.docker, ctx.getString(R.string.w_docker))
            v.addView(R.id.w_body, row)
            if (plan.stopped > 0) {
                // Parados en total, aunque el servidor solo mande los primeros nombres
                val missing = ((d.guests?.let { it.total - it.up } ?: 0) + (d.docker?.let { it.total - it.up } ?: 0))
                    .coerceAtLeast(stoppedTotal)
                if (plan.stopped == 1 && missing > 1) {
                    // Una sola línea para varios: los nombres seguidos
                    line(ctx.getString(R.string.w_stopped_all, d.stopped.joinToString(", ") { it.name }), crit)
                } else {
                    val names = if (missing > plan.stopped) plan.stopped - 1 else plan.stopped
                    d.stopped.take(names).forEach { s ->
                        line(ctx.getString(if (s.kind == "vm") R.string.w_stopped_f else R.string.w_stopped_m, s.name), crit)
                    }
                    if (missing > plan.stopped) line(ctx.getString(R.string.w_more, missing - names), crit)
                }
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

    override fun onDeleted(context: Context, ids: IntArray) {
        Widgets.forget(context, ids)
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
