package es.caib.invai.back.interna.admUnit.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Data Transfer Object of the detail of an organizational (administrative) unit: its own data, the
 * units above it in the tree and its valid direct children.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
public class AdmUnitDetailOutputDTO extends AdmUnitOutputDTO {

    /**
     * The units above this one, from the root of the tree down to its superior unit: the first one
     * is the root and the last one is its parent. Empty for the root, and when the parent is not
     * in the tree.
     */
    private List<AdmUnitOutputDTO> ancestors;

    /** The valid units (state V) whose superior unit is this one, ordered by name; the extinct, annulled and transitory ones are left out. */
    private List<AdmUnitOutputDTO> children;
}
