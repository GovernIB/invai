package es.caib.invai.back.service.model.admUnit;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit tests for {@link AdmUnitState}.
 */
class AdmUnitStateTest {

    @Test
    void fromCode_findsEachStateByTheCodeDir3caibGivesIt() {
        assertEquals(AdmUnitState.VALID, AdmUnitState.fromCode("V").orElseThrow());
        assertEquals(AdmUnitState.EXTINCT, AdmUnitState.fromCode("E").orElseThrow());
        assertEquals(AdmUnitState.ANNULLED, AdmUnitState.fromCode("A").orElseThrow());
        assertEquals(AdmUnitState.TRANSITORY, AdmUnitState.fromCode("T").orElseThrow());
    }

    @Test
    void fromCode_unknownOrMissingCodeIsEmpty() {
        assertTrue(AdmUnitState.fromCode("X").isEmpty());
        assertTrue(AdmUnitState.fromCode("v").isEmpty());
        assertTrue(AdmUnitState.fromCode(null).isEmpty());
    }

    @Test
    void getMessageKey_isBuiltFromTheCode() {
        assertEquals("adm.unit.state.V", AdmUnitState.VALID.getMessageKey());
        assertEquals("adm.unit.state.T", AdmUnitState.TRANSITORY.getMessageKey());
    }
}
