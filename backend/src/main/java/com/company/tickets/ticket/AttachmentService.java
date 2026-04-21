package com.company.tickets.ticket;

import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import com.company.tickets.security.UserPrincipal;
import com.company.tickets.ticket.dto.AttachmentDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class AttachmentService {
    private static final Set<String> ALLOWED_MIME = Set.of(
            "image/png", "image/jpeg", "image/gif", "image/webp",
            "application/pdf",
            "text/plain", "text/csv",
            "application/zip",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "application/msword", "application/vnd.ms-excel",
            "application/octet-stream"
    );

    private final AttachmentMapper attachmentMapper;
    private final TicketService ticketService;
    private final Path uploadDir;
    private final long maxBytes;

    public AttachmentService(AttachmentMapper attachmentMapper,
                             TicketService ticketService,
                             @Value("${app.upload.dir}") String uploadDir,
                             @Value("${app.upload.max-file-size-bytes}") long maxBytes) throws IOException {
        this.attachmentMapper = attachmentMapper;
        this.ticketService = ticketService;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath();
        this.maxBytes = maxBytes;
        Files.createDirectories(this.uploadDir);
    }

    @Transactional
    public AttachmentDto upload(String codeOrId, MultipartFile file, UserPrincipal viewer) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "File is required");
        }
        if (file.getSize() > maxBytes) {
            throw new ApiException(ErrorCode.PAYLOAD_TOO_LARGE, "File exceeds max size");
        }
        String mime = file.getContentType() == null ? "application/octet-stream" : file.getContentType();
        if (!ALLOWED_MIME.contains(mime)) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Unsupported file type: " + mime);
        }

        Ticket t = ticketService.requireReadable(codeOrId, viewer);

        Path ticketDir = uploadDir.resolve(String.valueOf(t.getId()));
        Files.createDirectories(ticketDir);
        String safeOriginal = sanitize(file.getOriginalFilename());
        String stored = UUID.randomUUID() + "_" + safeOriginal;
        Path dest = ticketDir.resolve(stored);
        try (var in = file.getInputStream()) {
            Files.copy(in, dest, StandardCopyOption.REPLACE_EXISTING);
        }

        Attachment a = new Attachment();
        a.setTicketId(t.getId());
        a.setUploaderId(viewer.id());
        a.setFilePath(dest.toString());
        a.setOriginalName(safeOriginal);
        a.setSizeBytes(file.getSize());
        a.setMime(mime);
        attachmentMapper.insert(a);
        return AttachmentDto.from(a);
    }

    public Attachment loadForDownload(String codeOrId, long attachmentId, UserPrincipal viewer) {
        Ticket t = ticketService.requireReadable(codeOrId, viewer);
        Attachment a = attachmentMapper.findById(attachmentId);
        if (a == null || !a.getTicketId().equals(t.getId())) {
            throw new ApiException(ErrorCode.NOT_FOUND, "Attachment not found");
        }
        return a;
    }

    private String sanitize(String name) {
        if (name == null || name.isBlank()) return "file";
        String base = Paths.get(name).getFileName().toString();
        // strip anything other than letters/digits/._- to neutralise traversal and odd chars
        String clean = base.replaceAll("[^A-Za-z0-9._-]", "_");
        if (clean.length() > 200) clean = clean.substring(0, 200);
        return clean.isBlank() ? "file" : clean;
    }
}
