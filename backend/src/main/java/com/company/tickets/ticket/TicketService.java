package com.company.tickets.ticket;

import com.company.tickets.assign.AutoAssignService;
import com.company.tickets.category.Category;
import com.company.tickets.category.CategoryService;
import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import com.company.tickets.common.PageResult;
import com.company.tickets.config.AdminBootstrap;
import com.company.tickets.security.UserPrincipal;
import com.company.tickets.ticket.dto.*;
import com.company.tickets.user.User;
import com.company.tickets.user.UserMapper;
import com.company.tickets.user.UserRole;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class TicketService {
    private final TicketMapper ticketMapper;
    private final TicketCommentMapper commentMapper;
    private final TicketHistoryMapper historyMapper;
    private final AttachmentMapper attachmentMapper;
    private final TicketCodeGenerator codeGenerator;
    private final CategoryService categoryService;
    private final UserMapper userMapper;
    private final AutoAssignService autoAssignService;

    public TicketService(TicketMapper ticketMapper,
                         TicketCommentMapper commentMapper,
                         TicketHistoryMapper historyMapper,
                         AttachmentMapper attachmentMapper,
                         TicketCodeGenerator codeGenerator,
                         CategoryService categoryService,
                         UserMapper userMapper,
                         AutoAssignService autoAssignService) {
        this.ticketMapper = ticketMapper;
        this.commentMapper = commentMapper;
        this.historyMapper = historyMapper;
        this.attachmentMapper = attachmentMapper;
        this.codeGenerator = codeGenerator;
        this.categoryService = categoryService;
        this.userMapper = userMapper;
        this.autoAssignService = autoAssignService;
    }

    public PageResult<TicketSummary> search(TicketFilter filter, int page, int size, UserPrincipal viewer) {
        TicketFilter scoped = scopeForViewer(filter, viewer);
        int offset = page * size;
        List<TicketSummary> items = ticketMapper.search(scoped, offset, size).stream()
                .map(TicketSummary::from).toList();
        long total = ticketMapper.count(scoped);
        return new PageResult<>(items, page, size, total);
    }

    public TicketDetail getDetail(String codeOrId, UserPrincipal viewer) {
        Ticket t = resolve(codeOrId);
        enforceReadAccess(t, viewer);
        boolean showInternal = isStaff(viewer);
        List<CommentDto> comments = commentMapper.findByTicket(t.getId(), showInternal).stream()
                .map(CommentDto::from).toList();
        List<HistoryEventDto> history = historyMapper.findByTicket(t.getId()).stream()
                .map(HistoryEventDto::from).toList();
        List<AttachmentDto> attachments = attachmentMapper.findByTicket(t.getId()).stream()
                .map(AttachmentDto::from).toList();
        return TicketDetail.from(t, comments, history, attachments);
    }

    @Transactional
    public TicketDetail create(CreateTicketRequest req, UserPrincipal viewer) {
        Category cat = categoryService.requireById(req.categoryId());
        if (!cat.isActive()) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Category is inactive");
        }
        TicketPriority priority = TicketPriority.parse(req.priority());

        Ticket t = new Ticket();
        t.setCode(codeGenerator.next());
        t.setTitle(req.title());
        t.setDescription(req.description());
        t.setCategoryId(req.categoryId());
        t.setPriority(priority.name());
        t.setStatus(TicketStatus.NEW.name());
        t.setRequesterId(viewer.id());
        t.setDueAt(OffsetDateTime.now().plus(priority.sla()));
        ticketMapper.insert(t);

        writeHistory(t.getId(), viewer.id(), "CREATED", null, null, null);

        autoAssign(t);

        return getDetail(t.getCode(), viewer);
    }

    /**
     * Runs the auto-assignment pipeline against a freshly-inserted ticket.
     * On success: sets assignee, transitions NEW -> OPEN, writes ASSIGNED
     * and STATUS_CHANGED history events attributed to the SYSTEM user.
     */
    private void autoAssign(Ticket t) {
        if (!autoAssignService.enabled()) return;
        Optional<Long> pick = autoAssignService.selectAssignee(t.getCategoryId(), t.getRequesterId());
        if (pick.isEmpty()) return;

        Long systemActorId = systemActorId();
        if (systemActorId == null) return;

        Long assigneeId = pick.get();
        t.setAssigneeId(assigneeId);
        String prevStatus = t.getStatus();
        if (TicketStatus.NEW.name().equals(prevStatus)) {
            t.setStatus(TicketStatus.OPEN.name());
        }
        ticketMapper.update(t);

        writeHistory(t.getId(), systemActorId, "ASSIGNED", "assignee_id",
                null, String.valueOf(assigneeId));
        if (!prevStatus.equals(t.getStatus())) {
            writeHistory(t.getId(), systemActorId, "STATUS_CHANGED", "status",
                    prevStatus, t.getStatus());
        }
    }

    private Long systemActorId() {
        User sys = userMapper.findByUsername(AdminBootstrap.SYSTEM_USERNAME);
        return sys == null ? null : sys.getId();
    }

    @Transactional
    public TicketDetail update(String codeOrId, UpdateTicketRequest req, UserPrincipal viewer) {
        Ticket t = resolve(codeOrId);
        enforceWriteAccess(t, viewer);

        boolean staff = isStaff(viewer);

        if (req.title() != null && !req.title().equals(t.getTitle())) {
            requireOwnerOrStaff(t, viewer);
            writeHistory(t.getId(), viewer.id(), "FIELD_CHANGED", "title", t.getTitle(), req.title());
            t.setTitle(req.title());
        }
        if (req.description() != null && !req.description().equals(t.getDescription())) {
            requireOwnerOrStaff(t, viewer);
            writeHistory(t.getId(), viewer.id(), "FIELD_CHANGED", "description", "<changed>", "<changed>");
            t.setDescription(req.description());
        }
        if (req.categoryId() != null && !req.categoryId().equals(t.getCategoryId())) {
            Category cat = categoryService.requireById(req.categoryId());
            if (!cat.isActive()) throw new ApiException(ErrorCode.BAD_REQUEST, "Category is inactive");
            writeHistory(t.getId(), viewer.id(), "CATEGORY_CHANGED", "category_id",
                    String.valueOf(t.getCategoryId()), String.valueOf(req.categoryId()));
            t.setCategoryId(req.categoryId());
        }
        if (req.priority() != null && !req.priority().equals(t.getPriority())) {
            if (!staff) throw new ApiException(ErrorCode.FORBIDDEN, "Only IT staff can change priority");
            TicketPriority newPriority = TicketPriority.parse(req.priority());
            writeHistory(t.getId(), viewer.id(), "PRIORITY_CHANGED", "priority", t.getPriority(), newPriority.name());
            t.setPriority(newPriority.name());
            t.setDueAt(OffsetDateTime.now().plus(newPriority.sla()));
        }
        if (req.assignee() != null) {
            if (!staff) throw new ApiException(ErrorCode.FORBIDDEN, "Only IT staff can assign tickets");
            Long newAssignee = req.assignee().id();
            if (!Objects.equals(newAssignee, t.getAssigneeId())) {
                if (newAssignee != null) {
                    User assignee = userMapper.findById(newAssignee);
                    if (assignee == null || !assignee.isActive()
                            || !(UserRole.IT_STAFF.name().equals(assignee.getRole())
                                 || UserRole.ADMIN.name().equals(assignee.getRole()))) {
                        throw new ApiException(ErrorCode.BAD_REQUEST, "Assignee must be an active IT staff member");
                    }
                }
                writeHistory(t.getId(), viewer.id(), "ASSIGNED", "assignee_id",
                        t.getAssigneeId() == null ? null : String.valueOf(t.getAssigneeId()),
                        newAssignee == null ? null : String.valueOf(newAssignee));
                t.setAssigneeId(newAssignee);
                // First assignment out of NEW moves to OPEN.
                if (newAssignee != null && TicketStatus.NEW.name().equals(t.getStatus())
                        && (req.status() == null)) {
                    writeHistory(t.getId(), viewer.id(), "STATUS_CHANGED", "status",
                            t.getStatus(), TicketStatus.OPEN.name());
                    t.setStatus(TicketStatus.OPEN.name());
                }
            }
        }
        if (req.status() != null && !req.status().equals(t.getStatus())) {
            TicketStatus current = TicketStatus.parse(t.getStatus());
            TicketStatus next = TicketStatus.parse(req.status());
            if (!current.canTransitionTo(next)) {
                throw new ApiException(ErrorCode.INVALID_STATUS_TRANSITION,
                        "Cannot transition from " + current + " to " + next);
            }
            boolean requesterReopening = next == TicketStatus.OPEN && current == TicketStatus.RESOLVED
                    && t.getRequesterId().equals(viewer.id());
            if (!staff && !requesterReopening) {
                throw new ApiException(ErrorCode.FORBIDDEN, "Only IT staff can change status");
            }
            writeHistory(t.getId(), viewer.id(), "STATUS_CHANGED", "status", current.name(), next.name());
            t.setStatus(next.name());
            if (next == TicketStatus.RESOLVED) t.setResolvedAt(OffsetDateTime.now());
            if (next == TicketStatus.CLOSED)   t.setClosedAt(OffsetDateTime.now());
            if (next == TicketStatus.OPEN && current == TicketStatus.RESOLVED) {
                t.setResolvedAt(null);
            }
        }
        ticketMapper.update(t);
        return getDetail(t.getCode(), viewer);
    }

    @Transactional
    public CommentDto addComment(String codeOrId, CreateCommentRequest req, UserPrincipal viewer) {
        Ticket t = resolve(codeOrId);
        enforceReadAccess(t, viewer);
        boolean internal = req.internal() != null && req.internal();
        if (internal && !isStaff(viewer)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "Only IT staff can post internal notes");
        }
        TicketComment c = new TicketComment();
        c.setTicketId(t.getId());
        c.setAuthorId(viewer.id());
        c.setBody(req.body());
        c.setInternal(internal);
        commentMapper.insert(c);

        writeHistory(t.getId(), viewer.id(), "COMMENTED", null, null,
                internal ? "internal" : "public");
        ticketMapper.update(t); // bumps updated_at
        return CommentDto.from(c);
    }

    private Ticket resolve(String codeOrId) {
        Ticket t = null;
        if (codeOrId.chars().allMatch(Character::isDigit)) {
            t = ticketMapper.findById(Long.parseLong(codeOrId));
        }
        if (t == null) {
            t = ticketMapper.findByCode(codeOrId);
        }
        if (t == null) throw new ApiException(ErrorCode.TICKET_NOT_FOUND, "Ticket not found");
        return t;
    }

    public Ticket requireReadable(String codeOrId, UserPrincipal viewer) {
        Ticket t = resolve(codeOrId);
        enforceReadAccess(t, viewer);
        return t;
    }

    private TicketFilter scopeForViewer(TicketFilter filter, UserPrincipal viewer) {
        if (isStaff(viewer)) return filter;
        // Requesters can only see their own tickets.
        return new TicketFilter(
                filter.statuses(), filter.assigneeId(), viewer.id(),
                filter.categoryId(), filter.priority(), filter.query(),
                filter.unassigned(),
                filter.sort()
        );
    }

    private void enforceReadAccess(Ticket t, UserPrincipal viewer) {
        if (isStaff(viewer)) return;
        if (!Objects.equals(t.getRequesterId(), viewer.id())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "You cannot view this ticket");
        }
    }

    private void enforceWriteAccess(Ticket t, UserPrincipal viewer) {
        if (isStaff(viewer)) return;
        if (!Objects.equals(t.getRequesterId(), viewer.id())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "You cannot modify this ticket");
        }
    }

    private void requireOwnerOrStaff(Ticket t, UserPrincipal viewer) {
        if (isStaff(viewer)) return;
        if (!Objects.equals(t.getRequesterId(), viewer.id())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "Only the requester or IT staff can edit this field");
        }
    }

    private boolean isStaff(UserPrincipal viewer) {
        return UserRole.IT_STAFF.name().equals(viewer.role()) || UserRole.ADMIN.name().equals(viewer.role());
    }

    private void writeHistory(long ticketId, long actorId, String type,
                              String field, String oldValue, String newValue) {
        TicketHistory h = new TicketHistory();
        h.setTicketId(ticketId);
        h.setActorId(actorId);
        h.setEventType(type);
        h.setField(field);
        h.setOldValue(oldValue);
        h.setNewValue(newValue);
        historyMapper.insert(h);
    }
}
