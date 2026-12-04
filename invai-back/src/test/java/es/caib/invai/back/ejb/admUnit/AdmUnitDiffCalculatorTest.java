package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffField;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit tests for {@link AdmUnitDiffCalculator}: what it decides to add, update and delete, and the
 * differences it registers for each case.
 */
class AdmUnitDiffCalculatorTest {

    private final AdmUnitDiffCalculator calculator = new AdmUnitDiffCalculator();

    private static AdmUnit unit(Long id, String code, String name, String nameCooficial, String parentCode, int level, String state, int version) {
        AdmUnit unit = new AdmUnit();
        unit.setId(id);
        unit.setCode(code);
        unit.setName(name);
        unit.setNameCooficial(nameCooficial);
        unit.setParentCode(parentCode);
        unit.setLevel(level);
        unit.setState(state);
        unit.setVersion(version);
        return unit;
    }

    private static AdmUnit saved(Long id, String code) {
        return unit(id, code, "Name " + code, "Nom " + code, "ROOT", 2, "V", 1);
    }

    private static AdmUnit fresh(String code) {
        return unit(null, code, "Name " + code, "Nom " + code, "ROOT", 2, "V", 1);
    }

    @Test
    void calculate_equalLists_hasNothingToDo() {
        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A"), saved(2L, "B")), List.of(fresh("A"), fresh("B")));

        assertTrue(changes.toInsert().isEmpty());
        assertTrue(changes.toUpdate().isEmpty());
        assertTrue(changes.toDeleteCodes().isEmpty());
        assertTrue(changes.diffs().isEmpty());
    }

    @Test
    void calculate_unitOnlyInDir3_isAddedWithItsShownName() {
        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A")), List.of(fresh("A"), fresh("B")));

        assertEquals(List.of("B"), changes.toInsert().stream().map(AdmUnit::getCode).toList());
        assertEquals(1, changes.diffs().size());
        AdmUnitSyncDiff diff = changes.diffs().get(0);
        assertEquals(AdmUnitDiffType.ADDED, diff.getType());
        assertEquals("B", diff.getUnitCode());
        assertEquals("Nom B", diff.getUnitName());
        assertNull(diff.getField());
        assertNull(diff.getOldValue());
        assertNull(diff.getNewValue());
    }

    @Test
    void calculate_unitOnlyInTheCopy_isRemovedWithItsLastName() {
        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A"), saved(2L, "B")), List.of(fresh("A")));

        assertEquals(List.of("B"), changes.toDeleteCodes());
        assertEquals(1, changes.diffs().size());
        assertEquals(AdmUnitDiffType.REMOVED, changes.diffs().get(0).getType());
        assertEquals("B", changes.diffs().get(0).getUnitCode());
        assertEquals("Nom B", changes.diffs().get(0).getUnitName());
        assertTrue(changes.toInsert().isEmpty());
        assertTrue(changes.toUpdate().isEmpty());
    }

    @Test
    void calculate_oneFieldChanged_registersThatFieldOnlyAndKeepsTheIdOfTheSavedUnit() {
        AdmUnit modified = fresh("A");
        modified.setName("New name");

        AdmUnitChanges changes = calculator.calculate(List.of(saved(7L, "A")), List.of(modified));

        assertEquals(1, changes.toUpdate().size());
        assertEquals(7L, changes.toUpdate().get(0).getId());
        assertEquals("New name", changes.toUpdate().get(0).getName());
        assertEquals(1, changes.diffs().size());
        AdmUnitSyncDiff diff = changes.diffs().get(0);
        assertEquals(AdmUnitDiffType.MODIFIED, diff.getType());
        assertEquals(AdmUnitDiffField.NAME, diff.getField());
        assertEquals("Name A", diff.getOldValue());
        assertEquals("New name", diff.getNewValue());
        assertEquals("Nom A", diff.getUnitName());
    }

    @Test
    void calculate_severalFieldsChanged_registersOneDifferencePerFieldButUpdatesTheUnitOnce() {
        AdmUnit modified = unit(null, "A", "Name A", "New cooficial", "OTHER", 3, "E", 2);

        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A")), List.of(modified));

        assertEquals(1, changes.toUpdate().size());
        assertEquals(
                List.of(AdmUnitDiffField.NAME_COOFFICIAL, AdmUnitDiffField.PARENT_CODE, AdmUnitDiffField.LEVEL, AdmUnitDiffField.STATE, AdmUnitDiffField.VERSION),
                changes.diffs().stream().map(AdmUnitSyncDiff::getField).toList());
        AdmUnitSyncDiff level = changes.diffs().get(2);
        assertEquals("2", level.getOldValue());
        assertEquals("3", level.getNewValue());
        AdmUnitSyncDiff version = changes.diffs().get(4);
        assertEquals("1", version.getOldValue());
        assertEquals("2", version.getNewValue());
    }

    @Test
    void calculate_moveOfAUnit_isAParentCodeModification() {
        AdmUnit moved = fresh("A");
        moved.setParentCode("OTHER");

        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A")), List.of(moved));

        assertEquals(1, changes.diffs().size());
        assertEquals(AdmUnitDiffField.PARENT_CODE, changes.diffs().get(0).getField());
        assertEquals("ROOT", changes.diffs().get(0).getOldValue());
        assertEquals("OTHER", changes.diffs().get(0).getNewValue());
    }

    @Test
    void calculate_cooficialNameAppearsOrDisappears_isADifferenceWithANullSide() {
        AdmUnit withoutCooficial = fresh("A");
        withoutCooficial.setNameCooficial(null);
        AdmUnit savedWithout = saved(2L, "B");
        savedWithout.setNameCooficial(null);

        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A"), savedWithout), List.of(withoutCooficial, fresh("B")));

        AdmUnitSyncDiff disappeared = changes.diffs().stream().filter(d -> d.getUnitCode().equals("A")).findFirst().orElseThrow();
        assertEquals(AdmUnitDiffField.NAME_COOFFICIAL, disappeared.getField());
        assertEquals("Nom A", disappeared.getOldValue());
        assertNull(disappeared.getNewValue());
        assertEquals("Name A", disappeared.getUnitName());
        AdmUnitSyncDiff appeared = changes.diffs().stream().filter(d -> d.getUnitCode().equals("B")).findFirst().orElseThrow();
        assertNull(appeared.getOldValue());
        assertEquals("Nom B", appeared.getNewValue());
    }

    @Test
    void calculate_everythingAtOnce_countsEachKind() {
        AdmUnit modified = fresh("MOD");
        modified.setState("E");

        AdmUnitChanges changes = calculator.calculate(
                List.of(saved(1L, "SAME"), saved(2L, "MOD"), saved(3L, "GONE")),
                List.of(fresh("SAME"), modified, fresh("NEW")));

        assertEquals(List.of("NEW"), changes.toInsert().stream().map(AdmUnit::getCode).toList());
        assertEquals(List.of("MOD"), changes.toUpdate().stream().map(AdmUnit::getCode).toList());
        assertEquals(List.of("GONE"), changes.toDeleteCodes());
        assertEquals(3, changes.diffs().size());
    }

    @Test
    void calculate_repeatedUnitInDir3_isTakenOnce() {
        AdmUnitChanges changes = calculator.calculate(List.of(), List.of(fresh("A"), fresh("A")));

        assertEquals(1, changes.toInsert().size());
        assertEquals(1, changes.diffs().size());
    }

    @Test
    void calculate_resultIsOrderedByLevelAndCode() {
        AdmUnit deep = unit(null, "A", "Deep", null, "B", 3, "V", 1);
        AdmUnit top = unit(null, "Z", "Top", null, "ROOT", 1, "V", 1);
        AdmUnit second = unit(null, "B", "Second", null, "Z", 2, "V", 1);

        AdmUnitChanges changes = calculator.calculate(List.of(), List.of(deep, second, top));

        assertEquals(List.of("Z", "B", "A"), changes.toInsert().stream().map(AdmUnit::getCode).toList());
        assertEquals(List.of("Z", "B", "A"), changes.diffs().stream().map(AdmUnitSyncDiff::getUnitCode).toList());
    }

    @Test
    void calculate_emptyDir3_removesEverything() {
        AdmUnitChanges changes = calculator.calculate(List.of(saved(1L, "A"), saved(2L, "B")), List.of());

        assertEquals(2, changes.toDeleteCodes().size());
        assertEquals(2, changes.diffs().size());
    }
}
