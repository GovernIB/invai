package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffField;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Compares the local copy of the units with the units that DIR3CAIB returns, by code, and works
 * out what to add, update and delete and the differences to register. It works on the units in
 * memory: it does not read nor write anything.
 *
 * @since 1.0.8
 */
@Component
public class AdmUnitDiffCalculator {

    /**
     * Compares the two lists of units. A unit that is repeated in a list is taken once, the first
     * time. The result is ordered by hierarchy level and code, so that it is the same every time.
     *
     * @param current the units of the local copy, with their identifiers
     * @param fetched the units that DIR3CAIB returns
     * @return the changes that leave the local copy equal to DIR3CAIB
     */
    public AdmUnitChanges calculate(Collection<AdmUnit> current, Collection<AdmUnit> fetched) {
        Map<String, AdmUnit> currentByCode = byCode(current);
        Map<String, AdmUnit> fetchedByCode = byCode(fetched);
        List<AdmUnit> toInsert = new ArrayList<>();
        List<AdmUnit> toUpdate = new ArrayList<>();
        List<String> toDeleteCodes = new ArrayList<>();
        List<AdmUnitSyncDiff> diffs = new ArrayList<>();

        for (AdmUnit fetchedUnit : fetchedByCode.values()) {
            AdmUnit currentUnit = currentByCode.get(fetchedUnit.getCode());
            if (Objects.isNull(currentUnit)) {
                toInsert.add(fetchedUnit);
                diffs.add(diff(fetchedUnit, AdmUnitDiffType.ADDED));
                continue;
            }
            List<AdmUnitSyncDiff> modifications = modifications(currentUnit, fetchedUnit);
            if (!modifications.isEmpty()) {
                fetchedUnit.setId(currentUnit.getId());
                toUpdate.add(fetchedUnit);
                diffs.addAll(modifications);
            }
        }
        for (AdmUnit currentUnit : currentByCode.values()) {
            if (!fetchedByCode.containsKey(currentUnit.getCode())) {
                toDeleteCodes.add(currentUnit.getCode());
                diffs.add(diff(currentUnit, AdmUnitDiffType.REMOVED));
            }
        }
        return new AdmUnitChanges(toInsert, toUpdate, toDeleteCodes, diffs);
    }

    /** One difference per field that has a different value in the two versions of the unit. */
    private static List<AdmUnitSyncDiff> modifications(AdmUnit current, AdmUnit fetched) {
        List<AdmUnitSyncDiff> modifications = new ArrayList<>();
        addIfDifferent(modifications, fetched, AdmUnitDiffField.NAME, current.getName(), fetched.getName());
        addIfDifferent(modifications, fetched, AdmUnitDiffField.NAME_COOFFICIAL, current.getNameCooficial(), fetched.getNameCooficial());
        addIfDifferent(modifications, fetched, AdmUnitDiffField.PARENT_CODE, current.getParentCode(), fetched.getParentCode());
        addIfDifferent(modifications, fetched, AdmUnitDiffField.LEVEL, current.getLevel(), fetched.getLevel());
        addIfDifferent(modifications, fetched, AdmUnitDiffField.STATE, current.getState(), fetched.getState());
        addIfDifferent(modifications, fetched, AdmUnitDiffField.VERSION, current.getVersion(), fetched.getVersion());
        return modifications;
    }

    private static void addIfDifferent(List<AdmUnitSyncDiff> modifications, AdmUnit unit, AdmUnitDiffField field, Object oldValue, Object newValue) {
        if (Objects.equals(oldValue, newValue)) {
            return;
        }
        AdmUnitSyncDiff modification = diff(unit, AdmUnitDiffType.MODIFIED);
        modification.setField(field);
        modification.setOldValue(Objects.isNull(oldValue) ? null : String.valueOf(oldValue));
        modification.setNewValue(Objects.isNull(newValue) ? null : String.valueOf(newValue));
        modifications.add(modification);
    }

    private static AdmUnitSyncDiff diff(AdmUnit unit, AdmUnitDiffType type) {
        AdmUnitSyncDiff diff = new AdmUnitSyncDiff();
        diff.setUnitCode(unit.getCode());
        diff.setUnitName(Objects.nonNull(unit.getNameCooficial()) ? unit.getNameCooficial() : unit.getName());
        diff.setType(type);
        return diff;
    }

    private static Map<String, AdmUnit> byCode(Collection<AdmUnit> units) {
        Comparator<AdmUnit> order = Comparator.comparing(AdmUnit::getLevel, Comparator.nullsFirst(Comparator.naturalOrder()))
                .thenComparing(AdmUnit::getCode);
        Map<String, AdmUnit> byCode = new LinkedHashMap<>();
        units.stream().sorted(order).forEach(unit -> byCode.putIfAbsent(unit.getCode(), unit));
        return byCode;
    }
}
