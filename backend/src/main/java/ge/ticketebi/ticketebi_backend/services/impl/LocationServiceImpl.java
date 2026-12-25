package ge.ticketebi.ticketebi_backend.services.impl;

import ge.ticketebi.ticketebi_backend.domain.dto.LocationDto;
import ge.ticketebi.ticketebi_backend.domain.entities.LocationEntity;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.exceptions.ResourceNotFoundException;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import ge.ticketebi.ticketebi_backend.repositories.EventRepository;
import ge.ticketebi.ticketebi_backend.repositories.LocationRepository;
import ge.ticketebi.ticketebi_backend.services.LocationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class LocationServiceImpl implements LocationService {

    private final LocationRepository locationRepository;
    private final EventRepository eventRepository;
    private final Mapper<LocationEntity, LocationDto> locationMapper;

    public LocationServiceImpl(
            LocationRepository locationRepository,
            EventRepository eventRepository,
            Mapper<LocationEntity, LocationDto> locationMapper) {
        this.locationRepository = locationRepository;
        this.eventRepository = eventRepository;
        this.locationMapper = locationMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<LocationDto> getLocations() {
        List<LocationEntity> locations = locationRepository.findAll();
        return locations.stream()
                .map(locationMapper::mapTo)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public LocationDto getLocationByName(String name) {
        LocationEntity entity = locationRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Location with name " + name + " not found"));
        return locationMapper.mapTo(entity);
    }

    @Override
    public LocationDto createLocation(LocationDto location) {
        if (locationRepository.findByName(location.getName()).isPresent()) {
            throw new InvalidRequestException("Location with name '" + location.getName() + "' already exists");
        }
        LocationEntity entity = locationMapper.mapFrom(location);
        LocationEntity saved = locationRepository.save(entity);
        return locationMapper.mapTo(saved);
    }

    @Override
    public void deleteLocation(String name) {
        LocationEntity location = locationRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Location with name " + name + " not found"));
        if (eventRepository.existsByLocation(location)) {
            throw new InvalidRequestException("Cannot delete location that is referenced by existing events");
        }
        locationRepository.delete(location);
    }

    @Override
    public LocationDto updateLocation(String name, LocationDto locationDto) {
        LocationEntity prev = locationRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Location with name " + name + " not found"));

        if (locationDto.getName() != null && !locationDto.getName().equals(prev.getName())) {
            if (locationRepository.findByName(locationDto.getName()).isPresent()) {
                throw new InvalidRequestException("Location with name '" + locationDto.getName() + "' already exists");
            }
            prev.setName(locationDto.getName());
        }
        if (locationDto.getAddress() != null) {
            prev.setAddress(locationDto.getAddress());
        }
        if (locationDto.getCity() != null) {
            prev.setCity(locationDto.getCity());
        }
        if (locationDto.getLatitude() != null) {
            prev.setLatitude(locationDto.getLatitude());
        }
        if (locationDto.getLongitude() != null) {
            prev.setLongitude(locationDto.getLongitude());
        }

        LocationEntity updated = locationRepository.save(prev);
        return locationMapper.mapTo(updated);
    }

}
