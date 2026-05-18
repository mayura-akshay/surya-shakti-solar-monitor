package suryashakti.app.data.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "solar_readings")
data class SolarReadingEntity(
    @PrimaryKey val id: Int,
    val energy: Double,
    val voltage: Double,
    val timestamp: Long,
    val status: String
)
