package ge.ticketebi.ticketebi_backend.mappers.impl;

import ge.ticketebi.ticketebi_backend.domain.dto.TicketResponse;
import ge.ticketebi.ticketebi_backend.domain.entities.EventEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.LocationEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.TicketEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.TicketTypeEntity;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import org.springframework.stereotype.Component;

@Component
public class TicketMapperImpl implements Mapper<TicketEntity, TicketResponse> {

    public static TicketResponse toDto(TicketEntity ticket) {
        TicketTypeEntity ticketType = ticket.getTicketType();
        EventEntity event = ticketType != null ? ticketType.getEvent() : null;
        LocationEntity location = event != null ? event.getLocation() : null;

        return TicketResponse.builder()
                .id(ticket.getId())
                .ticketNumber(ticket.getTicketNumber())
                .qrCode(ticket.getQrCode())
                .seatInfo(ticket.getSeatInfo())
                .email(ticket.getEmail())
                .status(ticket.getStatus())
                .checkedInAt(ticket.getCheckedInAt())
                .ticketTypeId(ticketType != null ? ticketType.getId() : null)
                .ticketTypeName(ticketType != null ? ticketType.getName() : null)
                .eventId(event != null ? event.getId() : null)
                .eventTitle(event != null ? event.getTitle() : null)
                .eventDate(event != null ? event.getDate() : null)
                .eventThumbnailUrl(event != null ? event.getThumbnailUrl() : null)
                .locationName(location != null ? location.getName() : null)
                .locationCity(location != null ? location.getCity() : null)
                .orderNumber(ticket.getOrder() != null ? ticket.getOrder().getOrderNumber() : null)
                .build();
    }

    @Override
    public TicketResponse mapTo(TicketEntity ticket) {
        return toDto(ticket);
    }

    @Override
    public TicketEntity mapFrom(TicketResponse ticketResponse) {
        throw new UnsupportedOperationException("TicketResponse to TicketEntity mapping is not supported");
    }
}
