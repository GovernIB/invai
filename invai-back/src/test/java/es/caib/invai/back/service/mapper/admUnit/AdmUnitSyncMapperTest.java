package es.caib.invai.back.service.mapper.admUnit;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncDiffEntity;
import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncEntity;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffField;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSync;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * Unit tests for {@link AdmUnitSyncMapper}, with the implementation that MapStruct generates.
 */
class AdmUnitSyncMapperTest {

    private static final LocalDateTime STARTED = LocalDateTime.of(2026, 11, 19, 10, 0, 0);
    private static final LocalDateTime FINISHED = LocalDateTime.of(2026, 11, 19, 10, 0, 7);

    private final AdmUnitSyncMapper mapper = Mappers.getMapper(AdmUnitSyncMapper.class);

    @Test
    void updateEntity_writesTheClosingDataAndNeverWhoLaunchedItNorWhen() {
        AdmUnitSyncEntity entity = new AdmUnitSyncEntity();
        entity.setId(5L);
        entity.setType(AdmUnitSyncType.MANUAL);
        entity.setStartedAt(STARTED);
        entity.setExecutedBy("admin");
        entity.setResult(AdmUnitSyncResult.RUNNING);

        AdmUnitSync closing = new AdmUnitSync();
        closing.setId(99L);
        closing.setType(AdmUnitSyncType.AUTOMATED);
        closing.setStartedAt(STARTED.minusDays(1));
        closing.setExecutedBy("someone else");
        closing.setFinishedAt(FINISHED);
        closing.setResult(AdmUnitSyncResult.OK);
        closing.setAddedCount(1);
        closing.setModifiedCount(2);
        closing.setRemovedCount(3);

        mapper.updateEntity(closing, entity);

        assertEquals(5L, entity.getId());
        assertEquals(AdmUnitSyncType.MANUAL, entity.getType());
        assertEquals(STARTED, entity.getStartedAt());
        assertEquals("admin", entity.getExecutedBy());
        assertEquals(FINISHED, entity.getFinishedAt());
        assertEquals(AdmUnitSyncResult.OK, entity.getResult());
        assertEquals(1, entity.getAddedCount());
        assertEquals(2, entity.getModifiedCount());
        assertEquals(3, entity.getRemovedCount());
    }

    @Test
    void updateEntity_aKoClearsTheCountersAndWritesTheReason() {
        AdmUnitSyncEntity entity = new AdmUnitSyncEntity();
        entity.setAddedCount(4);
        AdmUnitSync closing = new AdmUnitSync();
        closing.setFinishedAt(FINISHED);
        closing.setResult(AdmUnitSyncResult.KO);
        closing.setFailureReason("DIR3CAIB returned no units");

        mapper.updateEntity(closing, entity);

        assertNull(entity.getAddedCount());
        assertEquals("DIR3CAIB returned no units", entity.getFailureReason());
        assertEquals(AdmUnitSyncResult.KO, entity.getResult());
    }

    @Test
    void toResponse_exposesTheStartTheEndTheResultAndTheReason() {
        AdmUnitSync sync = new AdmUnitSync();
        sync.setId(5L);
        sync.setType(AdmUnitSyncType.AUTOMATED);
        sync.setStartedAt(STARTED);
        sync.setFinishedAt(FINISHED);
        sync.setResult(AdmUnitSyncResult.KO);
        sync.setFailureReason("boom");
        sync.setExecutedBy("SYSTEM_USER");

        AdmUnitSyncOutputDTO dto = mapper.toResponse(sync);

        assertEquals(5L, dto.getId());
        assertEquals(AdmUnitSyncType.AUTOMATED, dto.getType());
        assertEquals(STARTED, dto.getStartedAt());
        assertEquals(FINISHED, dto.getFinishedAt());
        assertEquals(AdmUnitSyncResult.KO, dto.getResult());
        assertEquals("boom", dto.getFailureReason());
        assertEquals("SYSTEM_USER", dto.getExecutedBy());
    }

    @Test
    void differences_goFromTheModelToTheEntityAndToTheDto() {
        AdmUnitSyncDiff diff = new AdmUnitSyncDiff();
        diff.setSyncId(5L);
        diff.setUnitCode("A04019281");
        diff.setUnitName("Fundacio Bit");
        diff.setType(AdmUnitDiffType.MODIFIED);
        diff.setField(AdmUnitDiffField.PARENT_CODE);
        diff.setOldValue("A04032314");
        diff.setNewValue("A04026911");

        AdmUnitSyncDiffEntity entity = mapper.toEntity(diff);
        AdmUnitSyncDiff back = mapper.toModel(entity);
        AdmUnitSyncDiffOutputDTO dto = mapper.toResponse(back);

        assertEquals(5L, entity.getSyncId());
        assertEquals(AdmUnitDiffType.MODIFIED, entity.getType());
        assertEquals(AdmUnitDiffField.PARENT_CODE, entity.getField());
        assertEquals("A04019281", dto.getUnitCode());
        assertEquals("Fundacio Bit", dto.getUnitName());
        assertEquals(AdmUnitDiffType.MODIFIED, dto.getType());
        assertEquals(AdmUnitDiffField.PARENT_CODE, dto.getField());
        assertEquals("A04032314", dto.getOldValue());
        assertEquals("A04026911", dto.getNewValue());
    }
}
