package ge.ticketebi.ticketebi_backend.services;

import ge.ticketebi.ticketebi_backend.domain.dto.LocationDto;
import ge.ticketebi.ticketebi_backend.domain.entities.LocationEntity;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import ge.ticketebi.ticketebi_backend.repositories.EventRepository;
import ge.ticketebi.ticketebi_backend.repositories.LocationRepository;
import ge.ticketebi.ticketebi_backend.services.impl.LocationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LocationServiceImplTest {

    @Mock private LocationRepository locationRepository;
    @Mock private EventRepository eventRepository;
    @Mock private Mapper<LocationEntity, LocationDto> locationMapper;

    @InjectMocks private LocationServiceImpl locationService;

    private LocationEntity existing;

    @BeforeEach
    void setUp() {
        existing = LocationEntity.builder()
                .id(1L)
                .name("Tbilisi Hall")
                .address("Old Address")
                .city("Tbilisi")
                .latitude(41.7)
                .longitude(44.8)
                .build();
    }

    @Test
    void deleteLocation_shouldThrow_whenReferencedByEvents() {
        when(locationRepository.findByName("Tbilisi Hall")).thenReturn(Optional.of(existing));
        when(eventRepository.existsByLocation(existing)).thenReturn(true);

        assertThatThrownBy(() -> locationService.deleteLocation("Tbilisi Hall"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("referenced by existing events");

        verify(locationRepository, never()).delete(any());
    }

    @Test
    void updateLocation_shouldUpdateAllProvidedFields() {
        LocationDto dto = LocationDto.builder()
                .name("Tbilisi Grand Hall")
                .address("Rustaveli 10")
                .city("Tbilisi")
                .latitude(41.72)
                .longitude(44.79)
                .build();

        when(locationRepository.findByName("Tbilisi Hall")).thenReturn(Optional.of(existing));
        when(locationRepository.findByName("Tbilisi Grand Hall")).thenReturn(Optional.empty());
        when(locationRepository.save(existing)).thenReturn(existing);
        when(locationMapper.mapTo(existing)).thenReturn(dto);

        LocationDto result = locationService.updateLocation("Tbilisi Hall", dto);

        assertThat(existing.getName()).isEqualTo("Tbilisi Grand Hall");
        assertThat(existing.getAddress()).isEqualTo("Rustaveli 10");
        assertThat(existing.getLatitude()).isEqualTo(41.72);
        assertThat(existing.getLongitude()).isEqualTo(44.79);
        assertThat(result).isEqualTo(dto);
    }
}
