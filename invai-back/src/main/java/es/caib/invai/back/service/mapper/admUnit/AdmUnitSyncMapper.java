package es.caib.invai.back.service.mapper.admUnit;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncDiffEntity;
import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncEntity;
import es.caib.invai.back.service.model.admUnit.AdmUnitSync;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * MapStruct mapper between the entities, the domain models and the outbound DTOs of the executions
 * of the synchronization of the units and of the differences they found.
 *
 * @since 1.0.8
 */
@Mapper(componentModel = "spring")
public interface AdmUnitSyncMapper {

    /**
     * Converts the entity of an execution into its domain model.
     *
     * @param entity the entity to convert
     * @return the domain model
     */
    AdmUnitSync toModel(AdmUnitSyncEntity entity);

    /**
     * Converts an execution into its entity.
     *
     * @param model the execution to convert
     * @return the entity
     */
    AdmUnitSyncEntity toEntity(AdmUnitSync model);

    /**
     * Copies onto the entity of an execution what changes when it is closed: its end time, result,
     * failure reason and counters. Who launched it and when never change.
     *
     * @param model  the execution with its closing data
     * @param entity the entity to update
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "type", ignore = true)
    @Mapping(target = "startedAt", ignore = true)
    @Mapping(target = "executedBy", ignore = true)
    void updateEntity(AdmUnitSync model, @MappingTarget AdmUnitSyncEntity entity);

    /**
     * Converts an execution into its outbound DTO.
     *
     * @param model the execution to convert
     * @return the outbound DTO
     */
    AdmUnitSyncOutputDTO toResponse(AdmUnitSync model);

    /**
     * Converts the entity of a difference into its domain model.
     *
     * @param entity the entity to convert
     * @return the domain model
     */
    AdmUnitSyncDiff toModel(AdmUnitSyncDiffEntity entity);

    /**
     * Converts a difference into its entity.
     *
     * @param model the difference to convert
     * @return the entity
     */
    AdmUnitSyncDiffEntity toEntity(AdmUnitSyncDiff model);

    /**
     * Converts a difference into its outbound DTO.
     *
     * @param model the difference to convert
     * @return the outbound DTO
     */
    AdmUnitSyncDiffOutputDTO toResponse(AdmUnitSyncDiff model);
}
