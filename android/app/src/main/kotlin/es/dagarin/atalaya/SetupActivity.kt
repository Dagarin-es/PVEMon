package es.dagarin.atalaya

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import java.util.concurrent.Executors

/** Pantalla de emparejado: dirección del servidor + código del dispositivo (escrito, pegado, escaneado o desde el enlace del QR). */
class SetupActivity : AppCompatActivity() {
    private lateinit var store: Store
    private lateinit var urlEt: EditText
    private lateinit var tokenEt: EditText
    private lateinit var status: TextView
    private lateinit var progress: ProgressBar
    private lateinit var connectBtn: Button
    private val exec = Executors.newSingleThreadExecutor()

    private val scanner = registerForActivityResult(ScanContract()) { r ->
        r.contents?.let { applyScanned(it, autoConnect = true) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = Store(this)
        setContentView(R.layout.activity_setup)
        urlEt = findViewById(R.id.url)
        tokenEt = findViewById(R.id.token)
        status = findViewById(R.id.status)
        progress = findViewById(R.id.progress)
        connectBtn = findViewById(R.id.connect)
        findViewById<TextView>(R.id.version).text = "Atalaya v${appVersionName()}"

        urlEt.setText(store.url ?: "")
        connectBtn.setOnClickListener { connect() }
        findViewById<Button>(R.id.scan).setOnClickListener {
            scanner.launch(
                ScanOptions().setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                    .setPrompt(getString(R.string.scan_prompt))
                    .setBeepEnabled(false)
                    .setOrientationLocked(false),
            )
        }
        handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent)
    }

    private fun handleIntent(i: Intent?) {
        val data = i?.dataString ?: return
        applyScanned(data, autoConnect = true)
    }

    private fun applyScanned(text: String, autoConnect: Boolean) {
        val pair = Api.parsePair(text)
        if (pair != null) {
            urlEt.setText(pair.first)
            tokenEt.setText(pair.second)
            if (autoConnect) connect()
        } else if (text.trim().startsWith("pvd_")) {
            tokenEt.setText(text.trim())
        }
    }

    private fun connect() {
        val url = Api.normalizeUrl(urlEt.text.toString())
        val token = tokenEt.text.toString().trim()
        if (url == null) { show(getString(R.string.err_invalid_url)); return }
        if (token.isEmpty()) { show(getString(R.string.err_empty_token)); return }
        busy(true)
        exec.execute {
            val r = Api.connect(url, token)
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                busy(false)
                when (r) {
                    is ApiResult.Ok -> {
                        store.url = url
                        store.token = token
                        Widgets.reset(applicationContext)
                        startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP))
                        finish()
                    }
                    is ApiResult.Unreachable -> show(getString(R.string.err_vpn_msg) + "\n\n" + getString(R.string.detail_label, r.detail))
                    is ApiResult.NotApp -> show(getString(R.string.err_not_app))
                    ApiResult.Unauthorized -> show(getString(R.string.err_unauthorized))
                    ApiResult.Throttled -> show(getString(R.string.err_throttle))
                    is ApiResult.Error -> show(getString(R.string.err_other, r.detail))
                }
            }
        }
    }

    private fun busy(b: Boolean) {
        progress.visibility = if (b) View.VISIBLE else View.GONE
        connectBtn.isEnabled = !b
        if (b) { status.text = getString(R.string.status_checking); status.visibility = View.VISIBLE }
    }

    private fun show(msg: String) {
        status.text = msg
        status.visibility = View.VISIBLE
    }

    override fun onDestroy() {
        exec.shutdownNow()
        super.onDestroy()
    }
}
