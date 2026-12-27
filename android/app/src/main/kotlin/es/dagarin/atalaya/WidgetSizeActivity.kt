package es.dagarin.atalaya

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity

/** Elegir el tamaño de letra de un widget. La abre el lanzador al añadirlo y desde los ajustes del widget. */
class WidgetSizeActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        val result = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
        // Si se sale sin elegir, Android no añade el widget
        setResult(RESULT_CANCELED, result)
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID || !Widgets.isOurs(this, id)) {
            finish()
            return
        }
        setContentView(R.layout.activity_widget_size)
        mapOf(R.id.s_normal to TextSize.NORMAL, R.id.s_large to TextSize.LARGE, R.id.s_huge to TextSize.HUGE).forEach { (button, size) ->
            findViewById<View>(button).setOnClickListener {
                Widgets.setSize(this, id, size)
                Widgets.render(this)
                Widgets.refreshAsync(applicationContext)
                setResult(RESULT_OK, result)
                finish()
            }
        }
    }
}
