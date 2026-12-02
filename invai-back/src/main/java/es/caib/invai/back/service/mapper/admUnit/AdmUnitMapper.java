package es.caib.invai.back.service.mapper.admUnit;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitDetailOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeOutputDTO;
import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import es.caib.invai.back.rest.dir3.UnidadRest;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.Objects;

/**
 * MapStruct mapper between the organizational (administrative) unit entity, its domain model, the
 * unit as DIR3CAIB returns it and its outbound DTOs.
 *
 * @since 1.0.5
 */
@Mapper(componentModel = "spring", imports = Objects.class, uses = AdmUnitStateMapper.class)
public interface AdmUnitMapper {

    /**
     * Converts the entity of a unit into its domain model.
     *
     * @param entity the entity to convert
     * @return the domain model
     */
    AdmUnit toModel(AdmUnitEntity entity);

    /**
     * Converts a unit as DIR3CAIB returns it into its domain model, with no identifier (it has none until it is saved).
     *
     * @param unidadRest the unit as DIR3CAIB returns it
     * @return the domain model
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "code", source = "codigo")
    @Mapping(target = "name", source = "denominacion")
    @Mapping(target = "nameCooficial", source = "denominacionCooficial")
    @Mapping(target = "parentCode", source = "codUnidadSuperior")
    @Mapping(target = "level", source = "nivelJerarquico")
    @Mapping(target = "state", source = "codigoEstadoEntidad")
    AdmUnit toModelFromDir3(UnidadRest unidadRest);

    /**
     * Converts a unit into a new entity.
     *
     * @param model the unit to convert
     * @return the entity, whose audit fields are filled when it is saved
     */
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "deletedBy", ignore = true)
    AdmUnitEntity toEntity(AdmUnit model);

    /**
     * Copies the values of DIR3CAIB onto the entity of a unit that is already saved.
     *
     * @param model  the unit with its new values
     * @param entity the entity to update
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "deletedBy", ignore = true)
    void updateEntity(AdmUnit model, @MappingTarget AdmUnitEntity entity);

    /**
     * Converts a unit into its outbound DTO. The name shown is the co-official denomination when
     * DIR3CAIB has one, and the denomination otherwise.
     *
     * @param model the unit to convert
     * @return the outbound DTO
     */
    @Mapping(target = "state", source = "state", qualifiedByName = "state")
    @Mapping(target = "name", expression = "java(Objects.nonNull(model.getNameCooficial()) ? model.getNameCooficial() : model.getName())")
    AdmUnitOutputDTO toResponse(AdmUnit model);

    /**
     * Converts a unit into the DTO of its detail, without the units above it and its children.
     *
     * @param model the unit to convert
     * @return the detail DTO, whose ancestors and children are to be filled in by the caller
     */
    @Mapping(target = "state", source = "state", qualifiedByName = "state")
    @Mapping(target = "name", expression = "java(Objects.nonNull(model.getNameCooficial()) ? model.getNameCooficial() : model.getName())")
    @Mapping(target = "ancestors", ignore = true)
    @Mapping(target = "children", ignore = true)
    AdmUnitDetailOutputDTO toDetail(AdmUnit model);

    /**
     * Converts a unit into the DTO of a node of the tree of units, without its children.
     *
     * @param model the unit to convert
     * @return the node, whose children are to be filled in by the caller
     */
    @Mapping(target = "state", source = "state", qualifiedByName = "state")
    @Mapping(target = "name", expression = "java(Objects.nonNull(model.getNameCooficial()) ? model.getNameCooficial() : model.getName())")
    @Mapping(target = "children", ignore = true)
    AdmUnitTreeOutputDTO toTree(AdmUnit model);
}
