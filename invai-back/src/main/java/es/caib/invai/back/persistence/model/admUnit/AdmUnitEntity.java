package es.caib.invai.back.persistence.model.admUnit;

import es.caib.invai.back.persistence.model.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.io.Serial;

/**
 * JPA entity mapping the local copy of the DIR3CAIB organizational (administrative) units, from the
 * {@code INV_ADM_UNIT} table. The copy is loaded once by the V.1.0.8 DML and kept in line with
 * DIR3CAIB by the synchronization; the applications reference a unit by {@link #code}, with no
 * foreign key.
 *
 * @since 1.0.8
 */
@Entity
@Table(name = "INV_ADM_UNIT")
@Getter
@Setter
public class AdmUnitEntity extends BaseEntity {

    @Serial
    private static final long serialVersionUID = 1L;

    /** Primary key unique identifier. */
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "INV_ADM_UNIT_SEQ")
    @SequenceGenerator(name = "INV_ADM_UNIT_SEQ", sequenceName = "INV_ADM_UNIT_SEQ", allocationSize = 1)
    @Column(name = "ID")
    private Long id;

    /** DIR3CAIB code of the unit, unique. */
    @Column(name = "CODE", nullable = false, length = 20)
    private String code;

    /** Denomination of the unit. */
    @Column(name = "NAME", nullable = false, length = 500)
    private String name;

    /** Co-official denomination, or {@code null} when DIR3CAIB has none. */
    @Column(name = "NAME_COOFFICIAL", length = 500)
    private String nameCooficial;

    /** DIR3CAIB code of the superior unit (the root points to a code that is not in the tree). */
    @Column(name = "PARENT_CODE", length = 20)
    private String parentCode;

    /** Depth in the tree: 1 is the root unit, 2 the departments (Conselleries). */
    @Column(name = "HIERARCHY_LEVEL", nullable = false)
    private Integer level;

    /** State code of the unit as DIR3CAIB returns it ({@code V} = valid). */
    @Column(name = "STATE", nullable = false, length = 10)
    private String state;

    /** Version of the unit in DIR3CAIB. */
    @Column(name = "DIR3_VERSION", nullable = false)
    private Integer version;
}
