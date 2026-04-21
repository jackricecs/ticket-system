package com.company.tickets.ticket;

import com.company.tickets.common.ApiResponse;
import com.company.tickets.common.PageResult;
import com.company.tickets.security.CurrentUser;
import com.company.tickets.security.UserPrincipal;
import com.company.tickets.ticket.dto.*;
import jakarta.validation.Valid;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/v1/tickets")
public class TicketController {
    private final TicketService ticketService;
    private final AttachmentService attachmentService;

    public TicketController(TicketService ticketService, AttachmentService attachmentService) {
        this.ticketService = ticketService;
        this.attachmentService = attachmentService;
    }

    @GetMapping
    public ApiResponse<List<TicketSummary>> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) Long requesterId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String priority,
            @RequestParam(name = "q", required = false) String query,
            @RequestParam(required = false) Boolean unassigned,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {

        UserPrincipal viewer = CurrentUser.require();
        int capped = Math.min(Math.max(size, 1), 100);

        TicketFilter filter = TicketFilter.builder()
                .statuses(status == null || status.isBlank() ? null
                        : Arrays.stream(status.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList())
                .assigneeId(assigneeId)
                .requesterId(requesterId)
                .categoryId(categoryId)
                .priority(priority)
                .query(query)
                .unassigned(unassigned)
                .sort(TicketSort.resolve(sort))
                .build();

        PageResult<TicketSummary> res = ticketService.search(filter, Math.max(page, 0), capped, viewer);
        return ApiResponse.ok(res.items(), res.toMeta());
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TicketDetail>> create(@Valid @RequestBody CreateTicketRequest req) {
        TicketDetail created = ticketService.create(req, CurrentUser.require());
        return ResponseEntity.status(201).body(ApiResponse.ok(created));
    }

    @GetMapping("/{idOrCode}")
    public ApiResponse<TicketDetail> get(@PathVariable String idOrCode) {
        return ApiResponse.ok(ticketService.getDetail(idOrCode, CurrentUser.require()));
    }

    @PatchMapping("/{idOrCode}")
    public ApiResponse<TicketDetail> update(@PathVariable String idOrCode,
                                            @Valid @RequestBody UpdateTicketRequest req) {
        return ApiResponse.ok(ticketService.update(idOrCode, req, CurrentUser.require()));
    }

    @PostMapping("/{idOrCode}/comments")
    public ResponseEntity<ApiResponse<CommentDto>> comment(@PathVariable String idOrCode,
                                                           @Valid @RequestBody CreateCommentRequest req) {
        CommentDto c = ticketService.addComment(idOrCode, req, CurrentUser.require());
        return ResponseEntity.status(201).body(ApiResponse.ok(c));
    }

    @PostMapping(value = "/{idOrCode}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<AttachmentDto>> upload(@PathVariable String idOrCode,
                                                             @RequestPart("file") MultipartFile file) throws IOException {
        AttachmentDto dto = attachmentService.upload(idOrCode, file, CurrentUser.require());
        return ResponseEntity.status(201).body(ApiResponse.ok(dto));
    }

    @GetMapping("/{idOrCode}/attachments/{attId}")
    public ResponseEntity<Resource> download(@PathVariable String idOrCode, @PathVariable long attId) {
        Attachment a = attachmentService.loadForDownload(idOrCode, attId, CurrentUser.require());
        PathResource resource = new PathResource(a.getFilePath());
        String encoded = URLEncoder.encode(a.getOriginalName(), StandardCharsets.UTF_8).replace("+", "%20");
        String safeAscii = StringUtils.replace(a.getOriginalName().replaceAll("[^A-Za-z0-9._-]", "_"), "\"", "");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, a.getMime())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + safeAscii + "\"; filename*=UTF-8''" + encoded)
                .contentLength(a.getSizeBytes())
                .body(resource);
    }
}
