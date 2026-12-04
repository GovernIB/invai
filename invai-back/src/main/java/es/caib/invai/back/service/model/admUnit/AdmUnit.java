package es.caib.invai.back.service.model.admUnit;

import lombok.Getter;
import lombok.Setter;

/**
 * Domain model of an organizational (administrative) unit of DIR3CAIB, as kept in the local copy.
 *
 * @since 1.0.8
 */
@Getter
@Setter
public class AdmUnit {

    /** Unique identifier. */
    private Long id;

    /** DIR3CAIB code of the unit. */
    private String code;

    /** Denomination of the unit. */
    private String name;

    /** Co-official denomination, or {@code null} when DIR3CAIB has none. */
    private String nameCooficial;

    /** DIR3CAIB code of the superior unit. */
    private String parentCode;

    /** Depth in the tree: 1 is the root unit, 2 the departments (Conselleries). */
    private Integer level;

    /** State code of the unit as DIR3CAIB returns it ({@code V} = valid). */
    private String state;

    /** Version of the unit in DIR3CAIB. */
    private Integer version;
}
