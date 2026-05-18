package suryashakti.app.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow
import suryashakti.app.data.entity.SolarReadingEntity

@Dao
interface SolarDao {
    @Query("SELECT * FROM solar_readings ORDER BY timestamp DESC")
    fun getAllReadings(): Flow<List<SolarReadingEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReadings(readings: List<SolarReadingEntity>)

    @Query("DELETE FROM solar_readings")
    suspend fun deleteAllReadings()
}
