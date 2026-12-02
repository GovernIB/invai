package es.caib.invai.back.interna.admUnit.DTO;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Data Transfer Object of the tree of organizational (administrative) units: an object that holds
 * the top units, so that the response can grow with more data without changing its shape.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdmUnitTreeListOutputDTO {

    /** The top units of the tree (the ones with no superior unit in it), ordered by name, each one with all the units below it. */
    private List<AdmUnitTreeOutputDTO> admUnit;
}
