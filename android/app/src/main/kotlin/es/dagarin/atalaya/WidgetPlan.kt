package es.dagarin.atalaya

/** Qué cabe en un widget según su tamaño (en dp). Sin Android, para poder probarlo. */
data class WidgetPlan(
    /** Ancho: contadores en tres cajas; estrecho: en filas. */
    val wide: Boolean,
    /** No hay más secciones: las cajas ocupan todo el alto. */
    val fill: Boolean,
    val nodes: Int,
    val backups: Int,
    val alerts: Int,
) {
    companion object {
        private const val PAD = 24
        private const val HEADER = 30
        private const val TITLE = 22
        private const val NODE = 30
        private const val LINE = 20

        fun of(widthDp: Int, heightDp: Int, nodes: Int, badBackups: Int, alerts: Int, hasNodes: Boolean): WidgetPlan {
            val wide = widthDp >= 220
            val rows = if (hasNodes) 3 else 2
            val counters = if (wide) 72 else rows * 36
            // Con dos filas de la pantalla (menos de 220 dp) solo van los contadores
            var free = if (heightDp < 220) 0 else heightDp - PAD - HEADER - counters

            fun take(count: Int, rowH: Int, max: Int): Int {
                val n = minOf(count, max, (free - TITLE) / rowH).coerceAtLeast(0)
                if (n > 0) free -= TITLE + n * rowH
                return n
            }

            var nNodes = 0
            var nBackups = 0
            var nAlerts = 0
            if (wide) {
                nNodes = take(nodes, NODE, 4)
                nBackups = take(badBackups, LINE, 2)
                nAlerts = take(alerts, LINE, 4)
            } else {
                // Estrecho: los nodos solo si además queda sitio para una alerta
                val reserve = if (alerts > 0) TITLE + LINE else 0
                val need = if (nodes > 0) TITLE + minOf(nodes, 2) * NODE else 0
                if (need > 0 && free >= need + reserve) nNodes = take(nodes, NODE, 2)
                nAlerts = take(alerts, LINE, 3)
            }
            return WidgetPlan(wide, nNodes == 0 && nBackups == 0 && nAlerts == 0, nNodes, nBackups, nAlerts)
        }
    }
}
