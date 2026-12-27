package es.dagarin.atalaya

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.util.concurrent.Executors

/**
 * La abre el botón ↻ del widget. Mientras consulta es invisible y deja pasar los toques (el círculo gira en el propio
 * widget): si actualiza, se cierra sin que se vea nada; si no puede, enseña solo la tarjeta «PVEMon desconectado».
 */
class RefreshActivity : AppCompatActivity() {
    private val exec = Executors.newSingleThreadExecutor()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_refresh)
        hidden(true)
        findViewById<Button>(R.id.d_close).setOnClickListener { finish() }
        findViewById<Button>(R.id.d_retry).setOnClickListener { run() }
        findViewById<Button>(R.id.d_vpn).setOnClickListener {
            vpnIntent()?.let { startActivity(it) }
            finish()
        }
        findViewById<View>(R.id.d_scrim).setOnClickListener { finish() }
        run()
    }

    private fun vpnIntent(): Intent? =
        listOf("com.wireguard.android", "com.tailscale.ipn")
            .firstNotNullOfOrNull { packageManager.getLaunchIntentForPackage(it) }

    private fun hidden(on: Boolean) {
        val flags = WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
        if (on) window.addFlags(flags) else window.clearFlags(flags)
        window.attributes = window.attributes.also { it.alpha = if (on) 0f else 1f }
    }

    private fun run() {
        val retry = findViewById<Button>(R.id.d_retry)
        retry.isEnabled = false
        retry.setText(R.string.w_checking)
        Widgets.render(applicationContext, busy = true)
        exec.execute {
            val r = Widgets.refresh(applicationContext)
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                retry.isEnabled = true
                retry.setText(R.string.btn_retry)
                when (r) {
                    is WidgetResult.Ok -> finish()
                    null -> { startActivity(Intent(this, MainActivity::class.java)); finish() }
                    WidgetResult.Unreachable -> show(
                        getString(R.string.w_disconnected, Widgets.lastBrand(this)),
                        getString(R.string.w_connect_vpn),
                        true,
                    )
                    WidgetResult.Unauthorized -> show(getString(R.string.err_unauthorized_title), getString(R.string.err_unauthorized), false)
                    WidgetResult.OldServer -> show(getString(R.string.app_name), getString(R.string.w_old_server), false)
                    is WidgetResult.Error -> show(getString(R.string.app_name), getString(R.string.err_other, r.detail), false)
                }
            }
        }
    }

    private fun show(title: String, msg: String, vpn: Boolean) {
        findViewById<TextView>(R.id.d_title).text = title
        findViewById<TextView>(R.id.d_msg).text = msg
        val at = Widgets.lastOkAt(this)
        val last = findViewById<TextView>(R.id.d_last)
        last.visibility = if (at > 0) View.VISIBLE else View.GONE
        if (at > 0) {
            last.text = getString(R.string.w_last, Widgets.time(at))
            val stale = WidgetData.isStale(at, System.currentTimeMillis())
            last.setTextColor(getColor(if (stale) R.color.w_crit else R.color.w_muted))
        }
        findViewById<View>(R.id.d_vpn).visibility = if (vpn && vpnIntent() != null) View.VISIBLE else View.GONE
        findViewById<View>(R.id.d_card).visibility = View.VISIBLE
        hidden(false)
    }

    override fun onDestroy() {
        exec.shutdownNow()
        super.onDestroy()
    }
}
