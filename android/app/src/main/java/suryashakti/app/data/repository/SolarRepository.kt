package suryashakti.app.data.repository

import com.google.firebase.FirebaseApp
import com.google.firebase.auth.ktx.auth
import com.google.firebase.firestore.ktx.firestore
import com.google.firebase.ktx.Firebase
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.tasks.await
import suryashakti.app.data.entity.SolarReadingEntity
import suryashakti.app.data.local.SolarDao

class SolarRepository(
    private val dao: SolarDao
) {
    private val db by lazy { Firebase.firestore }
    private val auth by lazy { Firebase.auth }
    
    val allReadings: Flow<List<SolarReadingEntity>> = dao.getAllReadings()

    /**
     * One-time refresh from Firestore to Room
     */
    suspend fun refreshReadings() {
        val isInitialized = try {
            FirebaseApp.getInstance()
            true
        } catch (e: Exception) {
            false
        }

        if (!isInitialized) return

        val userId = auth.currentUser?.uid ?: return
        try {
            val snapshot = db.collection("users").document(userId).collection("logs").get().await()
            val entities = snapshot.documents.mapNotNull { doc ->
                SolarReadingEntity(
                    id = doc.id.hashCode(),
                    energy = doc.getDouble("energy") ?: 0.0,
                    voltage = doc.getDouble("voltage") ?: 0.0,
                    timestamp = doc.getLong("timestamp") ?: 0L,
                    status = doc.getString("status") ?: "Unknown"
                )
            }
            dao.insertReadings(entities)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
