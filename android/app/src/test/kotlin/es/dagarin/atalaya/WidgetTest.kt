package es.dagarin.atalaya

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WidgetTest {
    private fun plan(w: Int, h: Int, bck: Boolean = false) =
        WidgetPlan.of(w, h, if (bck) 0 else 2, 1, 2, !bck)

    @Test fun pequenoSoloContadores() {
        val p = plan(160, 184)
        assertFalse(p.wide)
        assertTrue(p.fill)
    }

    @Test fun anchoYBajoSoloCajas() {
        assertTrue(plan(260, 184).fill)
        assertTrue(plan(350, 184).fill)
    }

    @Test fun tresPorTresLlevaNodosYCopiaConError() {
        val p = plan(260, 276)
        assertEquals(2, p.nodes)
        assertEquals(1, p.backups)
        assertEquals(0, p.alerts)
    }

    @Test fun estrechoMedianoLlevaAlertas() {
        val p = plan(170, 276)
        assertEquals(0, p.nodes)
        assertEquals(2, p.alerts)
    }

    @Test fun grandeLoLlevaTodo() {
        val p = plan(350, 368)
        assertEquals(2, p.nodes)
        assertEquals(1, p.backups)
        assertEquals(2, p.alerts)
    }

    @Test fun bckmonSinNodos() {
        assertEquals(0, plan(350, 368, bck = true).nodes)
    }

    @Test fun rojoTrasUnaHora() {
        assertFalse(WidgetData.isStale(0, WidgetData.STALE_MS))
        assertTrue(WidgetData.isStale(0, WidgetData.STALE_MS + 1))
    }

    @Test fun leeElResumen() {
        val d = WidgetData.parse(
            """{"app":"bckmon","nodes":null,"guests":null,"backups":{"ok":1,"total":2,"bad":1,"list":[{"name":"Fotos","state":"error","lastOkAt":null}]},"alerts":{"total":0,"list":[]}}""",
        )!!
        assertEquals("BCKMon", d.brand)
        assertNull(d.nodes)
        assertNull(d.badList[0].lastOkAt)
        assertNull(WidgetData.parse("<html>"))
    }
}
