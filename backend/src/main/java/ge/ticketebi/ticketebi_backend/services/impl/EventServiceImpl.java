package ge.ticketebi.ticketebi_backend.services.impl;

import ge.ticketebi.ticketebi_backend.domain.dto.*;
import ge.ticketebi.ticketebi_backend.domain.entities.*;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.exceptions.ResourceNotFoundException;
import ge.ticketebi.ticketebi_backend.exceptions.UnauthorizedActionException;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import ge.ticketebi.ticketebi_backend.mappers.ReqResMapper;
import ge.ticketebi.ticketebi_backend.repositories.CategoryRepository;
import ge.ticketebi.ticketebi_backend.repositories.EventRepository;
import ge.ticketebi.ticketebi_backend.repositories.LocationRepository;
import ge.ticketebi.ticketebi_backend.repositories.TicketTypeRepository;
import ge.ticketebi.ticketebi_backend.services.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class EventServiceImpl implements EventService {

    private static final long MAX_THUMBNAIL_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final ReqResMapper<EventEntity, EventRequest, EventResponse> eventMapper;
    private final Mapper<LocationEntity, LocationDto> locationMapper;
    private final Mapper<CategoryEntity, CategoryDto> categoryMapper;
    private final EventRepository eventRepository;
    private final LocationRepository locationRepository;
    private final CategoryRepository categoryRepository;
    private final TicketTypeRepository ticketTypeRepository;

    @Value("${app.uploads.dir:/app/uploads}")
    private String uploadsDir = "/app/uploads";

    @Override
    public EventResponse createEvent(EventRequest eventRequest, User organizer) {
        EventEntity event = eventMapper.toEntity(eventRequest);
        event.setOrganizer(organizer);
        event.setCreatedAt(LocalDateTime.now());

        Set<CategoryEntity> categories = eventRequest.getCategories() == null
                ? new HashSet<>()
                : eventRequest.getCategories().stream()
                .map(catDto -> categoryRepository.findByName(catDto.getName())
                        .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + catDto.getName())))
                .collect(Collectors.toSet());

        event.setCategories(categories);

        Optional<LocationEntity> existingLoc = locationRepository.findByName(event.getLocation().getName());
        LocationEntity location = existingLoc.orElseGet(() -> locationRepository.save(event.getLocation()));
        event.setLocation(location);

        eventRepository.save(event);

        return enrichSingle(eventMapper.toResponseDto(event), event.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EventResponse> getEvents() {
        return getEvents(null, null, null, null, null, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<EventResponse> getEvents(
            String query,
            String category,
            String city,
            LocalDateTime from,
            LocalDateTime to,
            String sort
    ) {
        List<EventEntity> events = eventRepository.findAllWithDetails();
        List<EventResponse> responses = enrichEvents(events);

        String qLower = (query != null && !query.isBlank()) ? query.trim().toLowerCase(Locale.ROOT) : null;
        String catLower = (category != null && !category.isBlank()) ? category.trim().toLowerCase(Locale.ROOT) : null;
        String cityLower = (city != null && !city.isBlank()) ? city.trim().toLowerCase(Locale.ROOT) : null;

        List<EventResponse> filtered = responses.stream()
                .filter(e -> qLower == null || matchesQuery(e, qLower))
                .filter(e -> catLower == null || matchesCategory(e, catLower))
                .filter(e -> cityLower == null || matchesCity(e, cityLower))
                .filter(e -> from == null || (e.getDate() != null && !e.getDate().isBefore(from)))
                .filter(e -> to == null || (e.getDate() != null && !e.getDate().isAfter(to)))
                .collect(Collectors.toCollection(ArrayList::new));

        if (sort != null && !sort.isBlank()) {
            switch (sort.trim().toLowerCase(Locale.ROOT)) {
                case "date_asc" -> filtered.sort(Comparator.comparing(EventResponse::getDate, Comparator.nullsLast(Comparator.naturalOrder())));
                case "date_desc" -> filtered.sort(Comparator.comparing(EventResponse::getDate, Comparator.nullsLast(Comparator.reverseOrder())));
                case "price_asc" -> filtered.sort(Comparator.comparing(EventResponse::getMinPrice, Comparator.nullsLast(Comparator.naturalOrder())));
                case "price_desc" -> filtered.sort(Comparator.comparing(EventResponse::getMinPrice, Comparator.nullsLast(Comparator.reverseOrder())));
                case "newest" -> filtered.sort(Comparator.comparing(EventResponse::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())));
                default -> { }
            }
        }

        return filtered;
    }

    @Override
    @Transactional(readOnly = true)
    public List<EventResponse> myEvents(User organizer) {
        List<EventEntity> events = eventRepository.findByOrganizerWithDetails(organizer);
        return enrichEvents(events);
    }

    @Override
    @Transactional(readOnly = true)
    public EventResponse getEventById(Long id) {
        EventEntity event = eventRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        return enrichSingle(eventMapper.toResponseDto(event), event.getId());
    }

    @Override
    public MessageResponse deleteEvent(Long id, User organizer) {
        EventEntity event = eventRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("event not found"));

        if (!organizer.getRole().equals(Role.ADMIN) && !event.getOrganizer().getId().equals(organizer.getId())) {
            throw new UnauthorizedActionException("You are not allowed to delete this event");
        }

        event.setDeleted(true);
        eventRepository.save(event);

        return new MessageResponse("Event deleted");
    }

    @Override
    public EventResponse updateEvent(Long id, EventUpdateRequest request, User organizer) {
        EventEntity event = eventRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("event not found"));

        if (!organizer.getRole().equals(Role.ADMIN) && !event.getOrganizer().getId().equals(organizer.getId())) {
            throw new UnauthorizedActionException("You are not allowed to perform update");
        }

        if (request.getTitle() != null) {
            event.setTitle(request.getTitle());
        }
        if (request.getDescription() != null) {
            event.setDescription(request.getDescription());
        }
        if (request.getDate() != null) {
            event.setDate(request.getDate());
        }
        if (request.getLocation() != null) {
            Optional<LocationEntity> existingLoc = locationRepository.findByName(request.getLocation().getName());
            LocationEntity loc;
            if (existingLoc.isPresent()) {
                loc = existingLoc.get();
                // Only mutate location metadata in-place if no other events share this venue
                if (eventRepository.countByLocationAndIdNot(loc, event.getId()) == 0) {
                    loc.setAddress(request.getLocation().getAddress());
                    loc.setCity(request.getLocation().getCity());
                    loc.setLatitude(request.getLocation().getLatitude());
                    loc.setLongitude(request.getLocation().getLongitude());
                    locationRepository.save(loc);
                }
            } else {
                loc = locationMapper.mapFrom(request.getLocation());
                loc = locationRepository.save(loc);
            }
            event.setLocation(loc);
        }

        if (request.getCategories() != null && !request.getCategories().isEmpty()) {
            Set<CategoryEntity> categories = request.getCategories().stream()
                    .map(dto -> categoryRepository.findByName(dto.getName())
                            .orElseThrow(() -> new ResourceNotFoundException(
                                    "Category not found: " + dto.getName())))
                    .collect(Collectors.toSet());
            event.setCategories(categories);
        }

        eventRepository.save(event);

        return enrichSingle(eventMapper.toResponseDto(event), event.getId());
    }

    @Override
    public MessageResponse uploadThumbnail(Long eventId, MultipartFile file, User organizer) {
        EventEntity event = eventRepository.findByIdAndDeletedFalse(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        if (!organizer.getRole().equals(Role.ADMIN) && !event.getOrganizer().getId().equals(organizer.getId())) {
            throw new UnauthorizedActionException("You are not allowed to update this event");
        }

        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("File is empty");
        }
        if (file.getSize() > MAX_THUMBNAIL_BYTES) {
            throw new InvalidRequestException("Image size must not exceed 5MB");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new InvalidRequestException("Only JPEG, PNG, and WebP images are supported");
        }

        try {
            byte[] bytes = file.getBytes();
            String safeExtension = detectImageExtension(bytes);
            if (safeExtension == null) {
                throw new InvalidRequestException("Invalid image file content");
            }

            Path baseDir = Paths.get(uploadsDir).toAbsolutePath().normalize();
            Path eventDir = baseDir.resolve("events").resolve(String.valueOf(eventId)).normalize();
            if (!eventDir.startsWith(baseDir)) {
                throw new InvalidRequestException("Invalid upload path");
            }
            Files.createDirectories(eventDir);

            String filename = UUID.randomUUID() + "." + safeExtension;
            Path filePath = eventDir.resolve(filename).normalize();
            if (!filePath.startsWith(eventDir)) {
                throw new InvalidRequestException("Invalid file path");
            }

            Files.copy(new ByteArrayInputStream(bytes), filePath, StandardCopyOption.REPLACE_EXISTING);

            String imageUrl = "/events/" + eventId + "/" + filename;
            event.setThumbnailUrl(imageUrl);
            eventRepository.save(event);

            return new MessageResponse(imageUrl);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store image", e);
        }
    }

    private String detectImageExtension(byte[] bytes) {
        if (bytes.length < 12) {
            return null;
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return "png";
        }
        // JPEG: FF D8 FF
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        // WEBP: RIFF....WEBP
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "webp";
        }
        return null;
    }

    private List<EventResponse> enrichEvents(List<EventEntity> events) {
        if (events.isEmpty()) {
            return List.of();
        }
        List<Long> eventIds = events.stream()
                .map(EventEntity::getId)
                .filter(Objects::nonNull)
                .toList();

        Map<Long, List<TicketTypeEntity>> ticketTypesByEvent = eventIds.isEmpty()
                ? Map.of()
                : ticketTypeRepository.findByEventIdIn(eventIds).stream()
                .collect(Collectors.groupingBy(tt -> tt.getEvent().getId()));

        return events.stream()
                .map(event -> {
                    EventResponse dto = eventMapper.toResponseDto(event);
                    applyTicketStats(dto, ticketTypesByEvent.getOrDefault(event.getId(), List.of()));
                    return dto;
                })
                .collect(Collectors.toList());
    }

    private EventResponse enrichSingle(EventResponse dto, Long eventId) {
        if (eventId != null) {
            List<TicketTypeEntity> types = ticketTypeRepository.findByEventId(eventId);
            applyTicketStats(dto, types);
        }
        return dto;
    }

    private void applyTicketStats(EventResponse dto, List<TicketTypeEntity> ticketTypes) {
        if (ticketTypes == null || ticketTypes.isEmpty()) {
            dto.setMinPrice(null);
            dto.setAvailableTickets(0);
            return;
        }
        BigDecimal minAvailablePrice = ticketTypes.stream()
                .filter(tt -> tt.getAvailableQuantity() > 0)
                .map(TicketTypeEntity::getPrice)
                .filter(Objects::nonNull)
                .min(Comparator.naturalOrder())
                .orElse(null);
        BigDecimal minPrice = minAvailablePrice != null
                ? minAvailablePrice
                : ticketTypes.stream()
                .map(TicketTypeEntity::getPrice)
                .filter(Objects::nonNull)
                .min(Comparator.naturalOrder())
                .orElse(null);
        int available = ticketTypes.stream()
                .mapToInt(TicketTypeEntity::getAvailableQuantity)
                .sum();
        dto.setMinPrice(minPrice);
        dto.setAvailableTickets(Math.max(0, available));
    }

    private boolean matchesQuery(EventResponse event, String qLower) {
        if (event.getTitle() != null && event.getTitle().toLowerCase(Locale.ROOT).contains(qLower)) {
            return true;
        }
        if (event.getDescription() != null && event.getDescription().toLowerCase(Locale.ROOT).contains(qLower)) {
            return true;
        }
        if (event.getLocation() != null) {
            if (event.getLocation().getName() != null
                    && event.getLocation().getName().toLowerCase(Locale.ROOT).contains(qLower)) {
                return true;
            }
            if (event.getLocation().getCity() != null
                    && event.getLocation().getCity().toLowerCase(Locale.ROOT).contains(qLower)) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesCategory(EventResponse event, String catLower) {
        return event.getCategories() != null && event.getCategories().stream()
                .anyMatch(c -> c.getName() != null && c.getName().trim().toLowerCase(Locale.ROOT).equals(catLower));
    }

    private boolean matchesCity(EventResponse event, String cityLower) {
        return event.getLocation() != null
                && event.getLocation().getCity() != null
                && event.getLocation().getCity().trim().toLowerCase(Locale.ROOT).equals(cityLower);
    }
}
