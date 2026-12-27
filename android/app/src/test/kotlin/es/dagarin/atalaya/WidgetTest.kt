package es.dagarin.atalaya

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WidgetTest {
    private fun plan(w: Int, h: Int, size: TextSize = TextSize.LARGE, bck: Boolean = false, stopped: Int = 2) =
        WidgetPlan.of(w, h, size, if (bck) 0 else 2, 1, 2, if (bck) 0 else stopped, !bck, !bck)

    @Test fun pequenoSoloContadores() {
        val p = plan(100, 100)
        assertFalse(p.wide)
        assertTrue(p.fill)
    }

    @Test fun anchoYBajoSoloCajas() {
        assertTrue(plan(270, 100).fill)
        assertTrue(plan(360, 100).fill)
    }

    @Test fun grandeLoLlevaTodo() {
        for (size in TextSize.entries) {
            val p = plan(450, 640, size)
            assertEquals(2, p.nodes)
            assertEquals(1, p.backups)
            assertTrue(p.guests)
            assertEquals(2, p.stopped)
            assertEquals(2, p.alerts)
        }
    }

    @Test fun conMenosSitioSeGuardaUnaAlerta() {
        val p = plan(360, 440)
        assertEquals(2, p.nodes)
        assertTrue(p.alerts >= 1)
    }

    @Test fun letraMayorCabeMenos() {
        fun lines(p: WidgetPlan) = p.nodes + p.backups + p.alerts + p.stopped
        assertTrue(lines(plan(360, 440, TextSize.HUGE, stopped = 4)) <= lines(plan(360, 440, TextSize.NORMAL, stopped = 4)))
    }

    @Test fun bckmonSinNodosNiVm() {
        val p = plan(360, 490, bck = true)
        assertEquals(0, p.nodes)
        assertFalse(p.guests)
    }

    @Test fun leeDiscoTemperaturaYParados() {
        val d = WidgetData.parse(
            """{"app":"pvemon","nodes":{"up":1,"total":1,"list":[{"name":"n","up":true,"cpu":1,"mem":2,"disk":41,"temp":52}]},"guests":{"up":0,"total":1,"stopped":[{"name":"win","kind":"vm"}]},"docker":{"up":1,"total":2,"stopped":[{"name":"jf","kind":"docker"}]},"backups":{"ok":0,"total":0,"bad":0,"list":[]},"alerts":{"total":0,"list":[]}}""",
        )!!
        assertEquals(52, d.nodeList[0].temp)
        assertEquals(41, d.nodeList[0].disk)
        assertEquals(listOf("win", "jf"), d.stopped.map { it.name })
        assertEquals(2, d.docker!!.total)
    }

    @Test fun servidorAnteriorSinDatosNuevos() {
        val d = WidgetData.parse(
            """{"app":"pvemon","nodes":{"up":1,"total":1,"list":[{"name":"n","up":true,"cpu":1,"mem":2}]},"guests":{"up":1,"total":1},"backups":{"ok":0,"total":0,"bad":0,"list":[]},"alerts":{"total":0,"list":[]}}""",
        )!!
        assertNull(d.nodeList[0].temp)
        assertNull(d.docker)
        assertTrue(d.stopped.isEmpty())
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
