package com.company.tickets.preference.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public record PreferencesRequest(@NotNull List<Long> categoryIds) {
}
