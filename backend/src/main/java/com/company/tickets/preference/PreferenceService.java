package com.company.tickets.preference;

import com.company.tickets.assign.AutoAssignProperties;
import com.company.tickets.category.Category;
import com.company.tickets.category.CategoryMapper;
import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import com.company.tickets.preference.dto.PreferencesResponse;
import com.company.tickets.ticket.AssigneeLoad;
import com.company.tickets.ticket.TicketMapper;
import com.company.tickets.user.User;
import com.company.tickets.user.UserMapper;
import com.company.tickets.user.UserRole;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class PreferenceService {
    private final StaffPreferenceMapper preferenceMapper;
    private final UserMapper userMapper;
    private final CategoryMapper categoryMapper;
    private final TicketMapper ticketMapper;
    private final AutoAssignProperties props;

    public PreferenceService(StaffPreferenceMapper preferenceMapper,
                             UserMapper userMapper,
                             CategoryMapper categoryMapper,
                             TicketMapper ticketMapper,
                             AutoAssignProperties props) {
        this.preferenceMapper = preferenceMapper;
        this.userMapper = userMapper;
        this.categoryMapper = categoryMapper;
        this.ticketMapper = ticketMapper;
        this.props = props;
    }

    public PreferencesResponse getResponse(long userId) {
        User u = requireStaff(userId);
        List<Long> ids = preferenceMapper.findCategoryIdsByUser(userId);
        return buildResponse(u, ids);
    }

    @Transactional
    public PreferencesResponse replacePreferences(long userId, List<Long> categoryIds) {
        User u = requireStaff(userId);
        Set<Long> unique = new HashSet<>(categoryIds == null ? List.of() : categoryIds);
        for (Long cid : unique) {
            Category cat = categoryMapper.findById(cid);
            if (cat == null) {
                throw new ApiException(ErrorCode.CATEGORY_NOT_FOUND,
                        "Category not found: " + cid);
            }
            if (!cat.isActive()) {
                throw new ApiException(ErrorCode.BAD_REQUEST,
                        "Category is inactive: " + cid);
            }
        }
        preferenceMapper.deleteByUser(userId);
        for (Long cid : unique) {
            preferenceMapper.insert(userId, cid);
        }
        return buildResponse(u, preferenceMapper.findCategoryIdsByUser(userId));
    }

    private PreferencesResponse buildResponse(User u, List<Long> categoryIds) {
        int load = currentLoad(u.getId());
        int effective = u.getConcurrentThreshold() != null
                ? u.getConcurrentThreshold()
                : props.defaultThreshold();
        return new PreferencesResponse(
                u.getId(),
                categoryIds,
                u.getConcurrentThreshold(),
                effective,
                u.isAutoAssignEnabled(),
                load
        );
    }

    private int currentLoad(long userId) {
        return ticketMapper.findActiveLoad().stream()
                .filter(r -> r.userId() == userId)
                .mapToInt(AssigneeLoad::activeCount)
                .findFirst()
                .orElse(0);
    }

    private User requireStaff(long userId) {
        User u = userMapper.findById(userId);
        if (u == null) throw new ApiException(ErrorCode.USER_NOT_FOUND, "User not found");
        if (!UserRole.IT_STAFF.name().equals(u.getRole())
                && !UserRole.ADMIN.name().equals(u.getRole())) {
            throw new ApiException(ErrorCode.BAD_REQUEST,
                    "Preferences are only available for IT staff");
        }
        return u;
    }
}
