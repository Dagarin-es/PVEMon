package es.dagarin.atalaya

import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import java.util.concurrent.Executors

/**
 * Abre la web de PVEMon/BCKMon a pantalla completa. Al arrancar canjea el código del dispositivo por una sesión;
 * si no hay respuesta, enseña el aviso «¿Tienes conectado el móvil a la VPN?».
 */
class MainActivity : AppCompatActivity() {
    private lateinit var store: Store
    private lateinit var web: WebView
    private lateinit var swipe: SwipeRefreshLayout
    private lateinit var progress: ProgressBar
    private lateinit var errorView: View
    private lateinit var errTitle: TextView
    private lateinit var errMsg: TextView
    private lateinit var errDetail: TextView
    private lateinit var btnVpn: Button
    private val exec = Executors.newSingleThreadExecutor()

    private var base = ""
    private var lastConnect = 0L
    /** La web avisa de que hay un menú o una ventana abiertos (ahí deslizar no debe recargar). */
    @Volatile private var overlayOpen = false
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val fileLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res.resultCode, res.data))
        fileCallback = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = Store(this)
        if (!store.configured) {
            startActivity(Intent(this, SetupActivity::class.java))
            finish()
            return
        }
        setContentView(R.layout.activity_main)
        web = findViewById(R.id.web)
        swipe = findViewById(R.id.swipe)
        progress = findViewById(R.id.progress)
        errorView = findViewById(R.id.error)
        errTitle = findViewById(R.id.err_title)
        errMsg = findViewById(R.id.err_msg)
        errDetail = findViewById(R.id.err_detail)
        btnVpn = findViewById(R.id.btn_vpn)

        configureWeb()
        swipe.setOnRefreshListener { web.reload() }
        swipe.setOnChildScrollUpCallback { _, _ -> overlayOpen || web.scrollY > 0 }
        findViewById<Button>(R.id.btn_retry).setOnClickListener { connect() }
        btnVpn.setOnClickListener { openVpnApp() }
        findViewById<Button>(R.id.btn_change).setOnClickListener {
            startActivity(Intent(this, SetupActivity::class.java))
        }
        btnVpn.visibility = if (vpnLaunchIntent() != null) View.VISIBLE else View.GONE

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (web.visibility == View.VISIBLE && web.canGoBack()) web.goBack() else finish()
            }
        })
        connect()
    }

    override fun onResume() {
        super.onResume()
        // Si la app estuvo un rato en segundo plano, se renueva la sesión (y se vuelve a comprobar la conexión)
        if (::store.isInitialized && store.configured && lastConnect != 0L &&
            System.currentTimeMillis() - lastConnect > REFRESH_AFTER_MS && progress.visibility != View.VISIBLE
        ) connect()
    }

    private fun configureWeb() {
        CookieManager.getInstance().setAcceptCookie(true)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            setSupportZoom(false)
            builtInZoomControls = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
        web.addJavascriptInterface(object {
            @JavascriptInterface
            fun overlay(open: Boolean) { overlayOpen = open }

            @JavascriptInterface
            fun version(): String = appVersionName()
        }, "AtalayaNative")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                val b = Uri.parse(base)
                if (u.scheme == b.scheme && u.host == b.host && u.port == b.port) return false
                try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: ActivityNotFoundException) { }
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                overlayOpen = false
            }

            override fun onPageFinished(view: WebView, url: String) {
                swipe.isRefreshing = false
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) showUnreachable(error.description.toString())
            }

            override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                // Sesión caducada o dispositivo quitado: se vuelve a canjear el código (como mucho una vez cada 10 s)
                if (request.isForMainFrame && response.statusCode == 401 &&
                    System.currentTimeMillis() - lastConnect > 10_000
                ) connect()
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams,
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try {
                    fileLauncher.launch(params.createIntent())
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    false
                }
            }
        }
        web.setDownloadListener { url, userAgent, contentDisposition, mime, _ ->
            val name = URLUtil.guessFileName(url, contentDisposition, mime)
            val req = DownloadManager.Request(Uri.parse(url))
                .addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url) ?: "")
                .addRequestHeader("User-Agent", userAgent)
                .setMimeType(mime)
                .setTitle(name)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
            (getSystemService(DOWNLOAD_SERVICE) as DownloadManager).enqueue(req)
        }
    }

    /** Comprueba el servidor, canjea el código y carga la web. */
    private fun connect() {
        val url = store.url ?: return
        val token = store.token ?: return
        base = url
        errorView.visibility = View.GONE
        progress.visibility = View.VISIBLE
        exec.execute {
            val r = Api.connect(url, token)
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                progress.visibility = View.GONE
                lastConnect = System.currentTimeMillis()
                when (r) {
                    is ApiResult.Ok -> {
                        val cm = CookieManager.getInstance()
                        cm.setCookie(url, r.cookie)
                        cm.flush()
                        swipe.visibility = View.VISIBLE
                        web.loadUrl("$url/")
                        Widgets.refreshAsync(applicationContext)
                    }
                    is ApiResult.Unreachable -> showError(getString(R.string.err_vpn_title), getString(R.string.err_vpn_msg), r.detail, true)
                    is ApiResult.NotApp -> showError(getString(R.string.err_vpn_title), getString(R.string.err_not_app), r.detail, false)
                    ApiResult.Unauthorized -> showError(getString(R.string.err_unauthorized_title), getString(R.string.err_unauthorized), null, false)
                    ApiResult.Throttled -> showError(getString(R.string.err_vpn_title), getString(R.string.err_throttle), null, false)
                    is ApiResult.Error -> showError(getString(R.string.err_vpn_title), getString(R.string.err_other, r.detail), null, false)
                }
            }
        }
    }

    private fun showUnreachable(detail: String) =
        showError(getString(R.string.err_vpn_title), getString(R.string.err_vpn_msg), detail, true)

    private fun showError(title: String, msg: String, detail: String?, vpnHint: Boolean) {
        swipe.visibility = View.GONE
        errTitle.text = title
        errMsg.text = msg
        errDetail.text = detail?.let { getString(R.string.detail_label, it) } ?: ""
        errDetail.visibility = if (detail != null) View.VISIBLE else View.GONE
        btnVpn.visibility = if (vpnHint && vpnLaunchIntent() != null) View.VISIBLE else View.GONE
        errorView.visibility = View.VISIBLE
    }

    private fun vpnLaunchIntent(): Intent? =
        VPN_PACKAGES.firstNotNullOfOrNull { packageManager.getLaunchIntentForPackage(it) }

    private fun openVpnApp() {
        vpnLaunchIntent()?.let { startActivity(it) }
    }

    override fun onDestroy() {
        exec.shutdownNow()
        if (::web.isInitialized) web.destroy()
        super.onDestroy()
    }

    private companion object {
        const val REFRESH_AFTER_MS = 10 * 60 * 1000L
        val VPN_PACKAGES = listOf("com.wireguard.android", "com.tailscale.ipn")
    }
}
