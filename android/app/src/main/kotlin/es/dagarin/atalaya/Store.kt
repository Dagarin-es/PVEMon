package es.dagarin.atalaya

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/** Dirección y código del dispositivo, cifrados con una clave del Keystore de Android. */
class Store(private val ctx: Context) {
    private val prefs: SharedPreferences = open()

    private fun open(): SharedPreferences {
        fun create(): SharedPreferences {
            val key = MasterKey.Builder(ctx).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build()
            return EncryptedSharedPreferences.create(
                ctx, FILE, key,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
            )
        }
        return try {
            create()
        } catch (e: Exception) {
            // Si el Keystore se ha reiniciado (restauración, cambio de bloqueo…) los datos ya no se pueden leer: se empieza de cero.
            ctx.deleteSharedPreferences(FILE)
            create()
        }
    }

    var url: String?
        get() = prefs.getString("url", null)
        set(v) { prefs.edit().putString("url", v).apply() }

    var token: String?
        get() = prefs.getString("token", null)
        set(v) { prefs.edit().putString("token", v).apply() }

    val configured: Boolean get() = !url.isNullOrBlank() && !token.isNullOrBlank()

    fun clear() { prefs.edit().clear().apply() }

    private companion object { const val FILE = "atalaya_secure" }
}
