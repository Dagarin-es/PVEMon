package es.dagarin.atalaya

import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.ServerSocket

class ApiTest {
    private var srv: ServerSocket? = null

    @After fun stop() { srv?.close() }

    /** Servidor HTTP mínimo (sin dependencias) que imita /api/health y /api/auth/device de PVEMon. */
    private fun serve(health: String = """{"ok":true,"app":"pvemon"}""", deviceCode: Int = 200): String {
        val ss = ServerSocket(0, 50, java.net.InetAddress.getByName("127.0.0.1"))
        srv = ss
        Thread {
            while (!ss.isClosed) {
                val c = try { ss.accept() } catch (e: Exception) { break }
                c.use {
                    val inp = it.getInputStream().buffered()
                    fun line(): String {
                        val sb = StringBuilder()
                        while (true) { val b = inp.read(); if (b < 0 || b == '\n'.code) break; if (b != '\r'.code) sb.append(b.toChar()) }
                        return sb.toString()
                    }
                    val first = line()
                    var len = 0
                    while (true) { val l = line(); if (l.isEmpty()) break; if (l.startsWith("Content-Length:", true)) len = l.substringAfter(':').trim().toInt() }
                    val body = if (len > 0) String(ByteArray(len).also { b -> var n = 0; while (n < len) { val r = inp.read(b, n, len - n); if (r < 0) break; n += r } }) else ""
                    val path = first.split(' ').getOrElse(1) { "" }
                    var code = 404; var out = "{}"; var cookie: String? = null
                    if (path == "/api/health") { code = 200; out = health }
                    else if (path == "/api/auth/device") {
                        if (deviceCode == 200 && body.contains("pvd_bueno")) { code = 200; out = """{"device":"Móvil"}"""; cookie = "pvemon_sid=abc; Path=/; HttpOnly" }
                        else { code = if (deviceCode == 200) 401 else deviceCode; out = """{"error":"x"}""" }
                    }
                    val bytes = out.toByteArray()
                    val head = "HTTP/1.1 $code X\r\nContent-Type: application/json\r\nContent-Length: ${bytes.size}\r\n" +
                        (if (cookie != null) "Set-Cookie: $cookie\r\n" else "") + "Connection: close\r\n\r\n"
                    it.getOutputStream().apply { write(head.toByteArray()); write(bytes); flush() }
                }
            }
        }.apply { isDaemon = true }.start()
        return "http://127.0.0.1:${ss.localPort}"
    }

    @Test fun normalizaDirecciones() {
        assertEquals("http://192.168.35.63:3000", Api.normalizeUrl(" 192.168.35.63:3000/ "))
        assertEquals("https://pvemon.example.com", Api.normalizeUrl("https://pvemon.example.com/"))
        assertNull(Api.normalizeUrl("   "))
    }

    @Test fun leeElEnlaceDeEmparejado() {
        val p = Api.parsePair("atalaya://pair?u=http%3A%2F%2F192.168.35.63%3A3000&t=pvd_abc-123_X")
        assertEquals("http://192.168.35.63:3000", p?.first)
        assertEquals("pvd_abc-123_X", p?.second)
        assertNull(Api.parsePair("https://otra.cosa/pair?u=1&t=2"))
        assertNull(Api.parsePair("atalaya://pair?u=solo"))
    }

    @Test fun conectaYDevuelveLaCookie() {
        val r = Api.connect(serve(), "pvd_bueno")
        assertTrue(r is ApiResult.Ok)
        r as ApiResult.Ok
        assertEquals("pvemon_sid=abc; Path=/; HttpOnly", r.cookie)
        assertEquals("Móvil", r.device)
    }

    @Test fun admiteBckmon() {
        assertTrue(Api.connect(serve("""{"ok":true,"app":"bckmon"}"""), "pvd_bueno") is ApiResult.Ok)
    }

    @Test fun codigoMaloEsNoAutorizado() {
        assertEquals(ApiResult.Unauthorized, Api.connect(serve(), "pvd_malo"))
    }

    @Test fun demasiadosIntentos() {
        assertEquals(ApiResult.Throttled, Api.connect(serve(deviceCode = 429), "pvd_bueno"))
    }

    @Test fun direccionQueNoEsLaAppSeDetecta() {
        assertTrue(Api.connect(serve("""{"ok":true}"""), "pvd_bueno") is ApiResult.NotApp)
    }

    @Test fun sinRespuestaEsInalcanzable() {
        val port = ServerSocket(0).use { it.localPort } // puerto libre y cerrado
        val r = Api.connect("http://127.0.0.1:$port", "pvd_bueno")
        assertTrue(r is ApiResult.Unreachable)
    }
}
