package com.stikin.backend.notes;

import com.stikin.backend.notes.dto.QuickPadResponse;
import com.stikin.backend.notes.dto.UpdateQuickPadRequest;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * Ownership-scoped service for the structured QuickPad document (independent from sticky notes).
 */
@Service
public class QuickPadService {

    private final QuickPadRepository quickPadRepository;

    public QuickPadService(QuickPadRepository quickPadRepository) {
        this.quickPadRepository = quickPadRepository;
    }

    public QuickPadResponse getQuickPad(String userId) {
        return quickPadRepository.findByUserId(userId)
                .map(QuickPadResponse::from)
                .orElseGet(() -> new QuickPadResponse(
                        List.of(new NoteEditorBlock("blk-initial", NoteBlockType.PARAGRAPH, "")),
                        null
                ));
    }

    public QuickPadResponse updateQuickPad(String userId, UpdateQuickPadRequest request) {
        List<NoteEditorBlock> blocks = request.blocks();
        validateUniqueBlockIds(blocks);

        QuickPadDocument doc = quickPadRepository.findByUserId(userId)
                .orElseGet(() -> new QuickPadDocument(userId, List.of()));
        doc.setBlocks(blocks);

        return QuickPadResponse.from(quickPadRepository.save(doc));
    }

    private static void validateUniqueBlockIds(List<NoteEditorBlock> blocks) {
        Set<String> seen = new HashSet<>();
        for (NoteEditorBlock block : blocks) {
            String trimmedId = block.id().trim();
            if (!seen.add(trimmedId)) {
                throw new IllegalArgumentException("Duplicate QuickPad block id: " + trimmedId);
            }
        }
    }
}
