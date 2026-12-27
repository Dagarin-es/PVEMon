package es.dagarin.atalaya

/** Tamaño de letra de un widget. La cabecera va siempre igual de grande. */
enum class TextSize(
    /** Texto normal (dp). El resto se calcula a partir de él. */
    val body: Float,
    /** Número de las cajas de resumen (dp). */
    val value: Float,
) {
    NORMAL(15.5f, 30f),
    LARGE(19f, 38f),
    HUGE(22f, 46f),
}

/** Qué cabe en un widget según su tamaño (en dp) y la letra elegida. Sin Android, para poder probarlo. */
data class WidgetPlan(
    /** Ancho: contadores en tres cajas; estrecho: en filas. */
    val wide: Boolean,
    /** No hay más secciones: las cajas ocupan todo el alto. */
    val fill: Boolean,
    val nodes: Int,
    val backups: Int,
    val alerts: Int,
    /** Sección de VM y contenedores (cuántos en marcha). */
    val guests: Boolean,
    /** Líneas de parados; si no caben todos, la última dice cuántos faltan. */
    val stopped: Int,
) {
    companion object {
        private const val PAD = 24
        private const val HEADER = 48

        fun of(
            widthDp: Int, heightDp: Int, size: TextSize,
            nodes: Int, badBackups: Int, alerts: Int, stopped: Int,
            hasNodes: Boolean, hasGuests: Boolean,
            /** Tamaño real del número de las cajas (menor en anchos medios). */
            value: Float = size.value,
        ): WidgetPlan {
            val wide = widthDp >= 220
            val b = size.body
            val line = b * 1.25f + 4
            val title = b * 1.0f + 10
            // Nombre, etiquetas y barra (ancho) o nombre, una línea y barra (estrecho)
            val node = b * 2.2f + 14
            val rows = if (hasNodes) 3 else 2
            val counters = if (wide) value * 1.2f + b * 1.1f + 22 else rows * (b * 1.3f + 16)
            // En widgets bajos solo van los contadores
            var free = if (heightDp < 220) 0f else heightDp - PAD - HEADER - counters

            fun take(count: Int, rowH: Float, max: Int): Int {
                val n = minOf(count, max, ((free - title) / rowH).toInt()).coerceAtLeast(0)
                if (n > 0) free -= title + n * rowH
                return n
            }

            val nNodes: Int
            var nBackups = 0
            var nAlerts: Int
            var showGuests = false
            var nStopped = 0
            if (wide) {
                nNodes = take(nodes, node, 4)
                nBackups = take(badBackups, line, 2)
                // Se guarda sitio para una alerta antes de repartir el resto
                nAlerts = take(alerts, line, 1)
                if (hasGuests && free >= title + line) {
                    showGuests = true
                    free -= title + line
                    nStopped = minOf(stopped, 4, (free / line).toInt()).coerceAtLeast(0)
                    free -= nStopped * line
                }
                if (nAlerts > 0) {
                    val more = minOf(alerts - nAlerts, 3, (free / line).toInt()).coerceAtLeast(0)
                    nAlerts += more
                    free -= more * line
                }
            } else {
                // Estrecho: los nodos solo si además queda sitio para una alerta
                val reserve = if (alerts > 0) title + line else 0f
                val need = if (nodes > 0) title + minOf(nodes, 2) * node else 0f
                nNodes = if (need > 0 && free >= need + reserve) take(nodes, node, 2) else 0
                nAlerts = take(alerts, line, 3)
            }
            val fill = nNodes == 0 && nBackups == 0 && nAlerts == 0 && !showGuests
            return WidgetPlan(wide, fill, nNodes, nBackups, nAlerts, showGuests, nStopped)
        }
    }
}
