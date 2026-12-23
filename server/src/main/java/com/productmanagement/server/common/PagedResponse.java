package com.productmanagement.server.common;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;

/**
 * Pagination payload returned by list/search endpoints.
 * Deliberately NOT Spring's {@link Page}: a stable wire format that is also
 * safely serialisable into Redis (PageImpl is not).
 */
public record PagedResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean last) implements Serializable {

    public static <T> PagedResponse<T> of(Page<T> page) {
        // ArrayList (not an unmodifiable view) so JDK cache serialisation works.
        return new PagedResponse<>(
                new ArrayList<>(page.getContent()),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast());
    }
}
