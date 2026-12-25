package ge.ticketebi.ticketebi_backend.services;

import ge.ticketebi.ticketebi_backend.domain.dto.UserDto;
import ge.ticketebi.ticketebi_backend.domain.dto.UserUpdateRequest;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderStatus;
import ge.ticketebi.ticketebi_backend.domain.entities.User;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import ge.ticketebi.ticketebi_backend.repositories.EventRepository;
import ge.ticketebi.ticketebi_backend.repositories.OrderRepository;
import ge.ticketebi.ticketebi_backend.repositories.RefreshTokenRepository;
import ge.ticketebi.ticketebi_backend.repositories.UserRepository;
import ge.ticketebi.ticketebi_backend.services.impl.UserServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private EventRepository eventRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private OrderService orderService;
    @Mock private Mapper<User, UserDto> userMapper;

    @InjectMocks private UserServiceImpl userService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("alice");
        user.setEmail("alice@mail.com");
        user.setPhoneNumber("+995555111222");
    }

    @Test
    void updateUser_shouldAllowUpdatingPhone_whenSameUsernameProvided() {
        UserUpdateRequest req = new UserUpdateRequest();
        req.setUsername("alice");
        req.setPhoneNumber("+995555999888");

        when(userRepository.existsByPhoneNumber("+995555999888")).thenReturn(false);
        when(userMapper.mapTo(user)).thenReturn(new UserDto());

        userService.updateUser(req, user);

        assertThat(user.getPhoneNumber()).isEqualTo("+995555999888");
        verify(userRepository, never()).existsByUsername(anyString());
        verify(userRepository).save(user);
    }

    @Test
    void deleteUser_shouldReject_whenUserHasConfirmedOrders() {
        when(orderRepository.existsByUserAndStatusIn(
                user, List.of(OrderStatus.CONFIRMED, OrderStatus.COMPLETED, OrderStatus.PENDING)))
                .thenReturn(true);

        assertThatThrownBy(() -> userService.deleteUser(user))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("active or confirmed orders");

        verify(userRepository, never()).delete(any());
    }
}
