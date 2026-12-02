package es.caib.invai.back.interna.admUnit.DTO;

import lombok.*;

/**
 * Data Transfer Object (DTO) used to represent the outgoing payload of an Administrative Unit.
 * <p>
 * This object filters and exposes core database fields to client applications, shielding the
 * underlying JPA domain entity structures.
 * </p>
 *
 * @since 1.0.1
 */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class AdmUnitOutputDTO {

    /** The unique corporate alphanumeric code identifying the administrative unit in DIR3CAIB. */
    private String code;

    /** The official localized descriptor name of the administrative unit (Catalan). */
    private String name;

    /**
     * DIR3CAIB code of this unit's parent in the tree. The tree's own root points to a code that
     * is not in the tree.
     */
    private String parentCode;

    /** 1-based depth of this unit within the tree (1 = the tree's own root, 2 = the departments). */
    private Integer level;

    /** State of the unit: the code DIR3CAIB gives it (V, E, A, T) and its text in the language of the request. */
    private AdmUnitStateOutputDTO state;

    /** Version of the unit in DIR3CAIB. */
    private Integer version;
}