package es.dagarin.atalaya

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.util.concurrent.Executors

/**
 * La abre el botón ↻ del widget, transparente sobre la pantalla de inicio. Si actualiza, se cierra sin decir nada;
 * si no puede, enseña la ventana «PVEMon desconectado».
 */
class RefreshActivity : AppCompatActivity() {
    private val exec = Executors.newSingleThreadExecutor()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_refresh)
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

    private fun run() {
        val card = findViewById<View>(R.id.d_card)
        val busy = findViewById<View>(R.id.d_busy)
        card.visibility = View.GONE
        busy.visibility = View.VISIBLE
        exec.execute {
            val r = Widgets.refresh(applicationContext)
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                busy.visibility = View.GONE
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
        if (at > 0) last.text = getString(R.string.w_last, android.text.format.DateUtils.getRelativeDateTimeString(
            this, at, android.text.format.DateUtils.MINUTE_IN_MILLIS, android.text.format.DateUtils.DAY_IN_MILLIS * 2, 0))
        findViewById<View>(R.id.d_vpn).visibility = if (vpn && vpnIntent() != null) View.VISIBLE else View.GONE
        findViewById<View>(R.id.d_card).visibility = View.VISIBLE
    }

    override fun onDestroy() {
        exec.shutdownNow()
        super.onDestroy()
    }
}
