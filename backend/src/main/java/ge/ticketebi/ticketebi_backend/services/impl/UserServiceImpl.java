package ge.ticketebi.ticketebi_backend.services.impl;

import ge.ticketebi.ticketebi_backend.domain.dto.MessageResponse;
import ge.ticketebi.ticketebi_backend.domain.dto.UserDto;
import ge.ticketebi.ticketebi_backend.domain.dto.UserUpdateRequest;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderStatus;
import ge.ticketebi.ticketebi_backend.domain.entities.User;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import ge.ticketebi.ticketebi_backend.repositories.EventRepository;
import ge.ticketebi.ticketebi_backend.repositories.OrderRepository;
import ge.ticketebi.ticketebi_backend.repositories.RefreshTokenRepository;
import ge.ticketebi.ticketebi_backend.repositories.UserRepository;
import ge.ticketebi.ticketebi_backend.services.OrderService;
import ge.ticketebi.ticketebi_backend.services.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final EventRepository eventRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final OrderService orderService;
    private final Mapper<User, UserDto> userMapper;

    @Override
    @Transactional(readOnly = true)
    public UserDto me(User user) {
        return userMapper.mapTo(user);
    }

    @Override
    public UserDto updateUser(UserUpdateRequest userUpdateRequest, User user) {
        if (userUpdateRequest.getUsername() != null) {
            String newUsername = userUpdateRequest.getUsername().trim();
            if (newUsername.isEmpty()) {
                throw new InvalidRequestException("Username cannot be blank");
            }
            if (!newUsername.equals(user.getUsername()) && userRepository.existsByUsername(newUsername)) {
                throw new InvalidRequestException("Username already exists");
            }
            user.setUsername(newUsername);
        }

        if (userUpdateRequest.getPhoneNumber() != null) {
            String newPhone = userUpdateRequest.getPhoneNumber().trim();
            if (!newPhone.equals(user.getPhoneNumber()) && userRepository.existsByPhoneNumber(newPhone)) {
                throw new InvalidRequestException("Phone number already in use");
            }
            user.setPhoneNumber(newPhone);
        }

        userRepository.save(user);
        return userMapper.mapTo(user);
    }

    @Override
    public MessageResponse deleteUser(User user) {
        if (orderRepository.existsByUserAndStatusIn(
                user, List.of(OrderStatus.CONFIRMED, OrderStatus.COMPLETED, OrderStatus.PENDING))) {
            throw new InvalidRequestException("Cannot delete account with active or confirmed orders");
        }
        if (eventRepository.existsByOrganizerAndDeletedFalse(user)) {
            throw new InvalidRequestException("Please delete your active events before deleting your account");
        }

        List<OrderEntity> draftOrders = orderRepository.findByUserAndStatus(user, OrderStatus.DRAFT);
        for (OrderEntity draft : draftOrders) {
            orderService.cancelOrder(draft.getId(), user);
        }

        refreshTokenRepository.revokeAllForUser(user.getId());
        userRepository.delete(user);
        return new MessageResponse("User deleted");
    }

}
