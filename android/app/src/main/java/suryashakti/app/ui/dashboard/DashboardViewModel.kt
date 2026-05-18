package suryashakti.app.ui.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import suryashakti.app.data.entity.SolarReadingEntity
import suryashakti.app.data.repository.SolarRepository

class DashboardViewModel(private val repository: SolarRepository) : ViewModel() {

    val uiState: StateFlow<List<SolarReadingEntity>> = repository.allReadings
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = emptyList()
        )

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            repository.refreshReadings()
        }
    }
}
