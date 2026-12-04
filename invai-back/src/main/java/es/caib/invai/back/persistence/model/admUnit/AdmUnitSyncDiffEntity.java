package es.caib.invai.back.persistence.model.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnitDiffField;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.io.Serial;
import java.io.Serializable;

/**
 * JPA entity mapping the differences that an execution of the synchronization found, from the
 * {@code INV_ADM_UNIT_SYNC_DIFF} table. Like the execution it belongs to, it is never edited nor
 * deleted and has no audit columns of its own.
 *
 * @since 1.0.8
 */
@Entity
@Table(name = "INV_ADM_UNIT_SYNC_DIFF")
@Getter
@Setter
public class AdmUnitSyncDiffEntity implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** Primary key unique identifier. */
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "INV_ADM_UNIT_SYNC_DIFF_SEQ")
    @SequenceGenerator(name = "INV_ADM_UNIT_SYNC_DIFF_SEQ", sequenceName = "INV_ADM_UNIT_SYNC_DIFF_SEQ", allocationSize = 1)
    @Column(name = "ID")
    private Long id;

    /** Execution of the synchronization that found the difference. */
    @Column(name = "SYNC_ID", nullable = false)
    private Long syncId;

    /** DIR3CAIB code of the unit. */
    @Column(name = "UNIT_CODE", nullable = false, length = 20)
    private String unitCode;

    /** Name shown for the unit when the difference was found. */
    @Column(name = "UNIT_NAME", nullable = false, length = 500)
    private String unitName;

    /** Kind of difference. */
    @Enumerated(EnumType.STRING)
    @Column(name = "DIFF_TYPE", nullable = false, length = 10)
    private AdmUnitDiffType type;

    /** Field that changed; only for a modified unit. */
    @Enumerated(EnumType.STRING)
    @Column(name = "FIELD", length = 20)
    private AdmUnitDiffField field;

    /** Value of the field before the synchronization; only for a modified unit. */
    @Column(name = "OLD_VALUE", length = 500)
    private String oldValue;

    /** Value of the field after the synchronization; only for a modified unit. */
    @Column(name = "NEW_VALUE", length = 500)
    private String newValue;
}
