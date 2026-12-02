CREATE TABLE INV_ADM_UNIT
(
    ID              NUMBER(19)         NOT NULL,
    CODE            VARCHAR2(20 CHAR)  NOT NULL,
    NAME            VARCHAR2(500 CHAR) NOT NULL,
    NAME_COOFFICIAL VARCHAR2(500 CHAR),
    PARENT_CODE     VARCHAR2(20 CHAR),
    HIERARCHY_LEVEL NUMBER(3)          NOT NULL,
    STATE           VARCHAR2(10 CHAR)  NOT NULL,
    DIR3_VERSION    NUMBER(10)         NOT NULL,
    CREATED_AT      TIMESTAMP(6)       NOT NULL,
    CREATED_BY      VARCHAR2(64 CHAR)  NOT NULL,
    UPDATED_AT      TIMESTAMP(6),
    UPDATED_BY      VARCHAR2(64 CHAR),
    DELETED_AT      TIMESTAMP(6),
    DELETED_BY      VARCHAR2(64 CHAR)
);

COMMENT ON TABLE INV_ADM_UNIT IS 'Local copy of the organizational (administrative) units of DIR3CAIB, the tree under the root unit (es.caib.invai.dir3caib.root-adm-unit-code). Loaded once by script 61 and then kept in line with DIR3CAIB by the synchronization, which compares by CODE and registers every difference. The applications reference a unit by CODE without a foreign key';
COMMENT ON COLUMN INV_ADM_UNIT.ID IS 'Unique identifier';
COMMENT ON COLUMN INV_ADM_UNIT.CODE IS 'DIR3CAIB code of the unit (codigo), unique';
COMMENT ON COLUMN INV_ADM_UNIT.NAME IS 'Denomination of the unit (denominacion)';
COMMENT ON COLUMN INV_ADM_UNIT.NAME_COOFFICIAL IS 'Co-official denomination (denominacionCooficial), NULL when DIR3CAIB has none; the name shown is this one, or NAME when it is NULL';
COMMENT ON COLUMN INV_ADM_UNIT.PARENT_CODE IS 'DIR3CAIB code of the superior unit (codUnidadSuperior). No foreign key: the root unit points to A99999999, which is not in the tree';
COMMENT ON COLUMN INV_ADM_UNIT.HIERARCHY_LEVEL IS 'Depth in the tree (nivelJerarquico): 1 is the root unit, 2 the departments (Conselleries)';
COMMENT ON COLUMN INV_ADM_UNIT.STATE IS 'State code of the unit as DIR3CAIB returns it (codigoEstadoEntidad), V = valid';
COMMENT ON COLUMN INV_ADM_UNIT.DIR3_VERSION IS 'Version of the unit in DIR3CAIB (version)';
COMMENT ON COLUMN INV_ADM_UNIT.CREATED_AT IS 'Audit timestamp registering record creation';
COMMENT ON COLUMN INV_ADM_UNIT.CREATED_BY IS 'Audit identifier of the user or system process that created the record';
COMMENT ON COLUMN INV_ADM_UNIT.UPDATED_AT IS 'Audit timestamp registering latest data update';
COMMENT ON COLUMN INV_ADM_UNIT.UPDATED_BY IS 'Audit identifier of the user who performed the latest update';
COMMENT ON COLUMN INV_ADM_UNIT.DELETED_AT IS 'Audit timestamp registering record soft-deletion (not used here: a unit that DIR3 no longer returns is deleted)';
COMMENT ON COLUMN INV_ADM_UNIT.DELETED_BY IS 'Audit identifier of the user who soft-deleted the record';

CREATE TABLE INV_ADM_UNIT_SYNC
(
    ID             NUMBER(19)        NOT NULL,
    SYNC_TYPE      VARCHAR2(10 CHAR) NOT NULL,
    STARTED_AT     TIMESTAMP(6)      NOT NULL,
    FINISHED_AT    TIMESTAMP(6),
    RESULT         VARCHAR2(10 CHAR) NOT NULL,
    FAILURE_REASON VARCHAR2(4000 CHAR),
    ADDED_COUNT    NUMBER(10),
    MODIFIED_COUNT NUMBER(10),
    REMOVED_COUNT  NUMBER(10),
    EXECUTED_BY    VARCHAR2(64 CHAR) NOT NULL
);

COMMENT ON TABLE INV_ADM_UNIT_SYNC IS 'Executions of the synchronization of INV_ADM_UNIT with DIR3CAIB. A row is inserted, with RESULT = RUNNING, when the synchronization is launched, and closed with the end time and OK or KO when it finishes; there is at most one RUNNING row';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.ID IS 'Unique identifier';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.SYNC_TYPE IS 'MANUAL (launched by a user) or AUTOMATED (launched by the scheduler)';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.STARTED_AT IS 'Moment the synchronization was launched';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.FINISHED_AT IS 'Moment the synchronization finished, whether it went OK or KO; NULL while it is RUNNING';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.RESULT IS 'RUNNING, OK or KO. A KO leaves INV_ADM_UNIT as it was';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.FAILURE_REASON IS 'Why the synchronization was KO; NULL when it was not';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.ADDED_COUNT IS 'Units added to INV_ADM_UNIT; NULL until the synchronization is OK';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.MODIFIED_COUNT IS 'Units with at least one field modified; NULL until the synchronization is OK';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.REMOVED_COUNT IS 'Units removed from INV_ADM_UNIT; NULL until the synchronization is OK';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC.EXECUTED_BY IS 'User that launched the synchronization, or the system process';

CREATE TABLE INV_ADM_UNIT_SYNC_DIFF
(
    ID        NUMBER(19)         NOT NULL,
    SYNC_ID   NUMBER(19)         NOT NULL,
    UNIT_CODE VARCHAR2(20 CHAR)  NOT NULL,
    UNIT_NAME VARCHAR2(500 CHAR) NOT NULL,
    DIFF_TYPE VARCHAR2(10 CHAR)  NOT NULL,
    FIELD     VARCHAR2(20 CHAR),
    OLD_VALUE VARCHAR2(500 CHAR),
    NEW_VALUE VARCHAR2(500 CHAR)
);

COMMENT ON TABLE INV_ADM_UNIT_SYNC_DIFF IS 'Differences found by an execution of the synchronization between INV_ADM_UNIT and DIR3CAIB: one row per unit added or removed, and one per field modified';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.ID IS 'Unique identifier';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.SYNC_ID IS 'Execution of the synchronization that found the difference (INV_ADM_UNIT_SYNC)';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.UNIT_CODE IS 'DIR3CAIB code of the unit';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.UNIT_NAME IS 'Name shown for the unit when the difference was found (its new one, or the last one if it was removed)';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.DIFF_TYPE IS 'ADDED, REMOVED or MODIFIED';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.FIELD IS 'Field modified (NAME, NAME_COOFFICIAL, PARENT_CODE, LEVEL, STATE or VERSION); only when DIFF_TYPE = MODIFIED';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.OLD_VALUE IS 'Value of the field before the synchronization; only when DIFF_TYPE = MODIFIED';
COMMENT ON COLUMN INV_ADM_UNIT_SYNC_DIFF.NEW_VALUE IS 'Value of the field after the synchronization; only when DIFF_TYPE = MODIFIED';
