package es.caib.invai.back.interna.admUnit.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

/**
 * Data Transfer Object of an organizational (administrative) unit within the tree of units: its own
 * data and the units below it, each one with its own children in turn.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
public class AdmUnitTreeOutputDTO extends AdmUnitOutputDTO {

    /** The units whose superior unit is this one and that the tree includes, ordered by name; empty for a leaf. */
    private List<AdmUnitTreeOutputDTO> children = new ArrayList<>();
}
