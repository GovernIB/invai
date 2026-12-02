package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.exception.ServiceAccountTokenException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitRepository;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitSyncRepository;
import es.caib.invai.back.rest.dir3.Dir3CaibClient;
import es.caib.invai.back.rest.dir3.UnidadRest;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitMapper;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitSyncMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSync;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import es.caib.invai.back.utils.Constants;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AdmUnitSyncServiceFacadeBean}, with the repositories, the DIR3CAIB client and
 * the transaction manager mocked and the mappers and the calculator real: what is registered when a
 * synchronization starts, goes well and fails, and that a failure leaves the units as they were.
 */
@ExtendWith(MockitoExtension.class)
class AdmUnitSyncServiceFacadeBeanTest {

    private static final String ROOT = "A04003003";

    @Mock
    private AdmUnitRepository admUnitRepository;

    @Mock
    private AdmUnitSyncRepository admUnitSyncRepository;

    @Mock
    private Dir3CaibClient dir3CaibClient;

    @Mock
    private PlatformTransactionManager transactionManager;

    @Spy
    private AdmUnitMapper admUnitMapper = Mappers.getMapper(AdmUnitMapper.class);

    @Spy
    private AdmUnitSyncMapper admUnitSyncMapper = Mappers.getMapper(AdmUnitSyncMapper.class);

    @Spy
    private AdmUnitDiffCalculator admUnitDiffCalculator = new AdmUnitDiffCalculator();

    @InjectMocks
    private AdmUnitSyncServiceFacadeBean facade;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(facade, "rootAdmUnitCode", ROOT);
        lenient().when(admUnitSyncRepository.create(any(AdmUnitSync.class))).thenAnswer(invocation -> {
            AdmUnitSync sync = invocation.getArgument(0);
            sync.setId(5L);
            return sync;
        });
        lenient().when(admUnitSyncRepository.update(any(AdmUnitSync.class))).thenAnswer(invocation -> invocation.getArgument(0));
        lenient().when(admUnitSyncRepository.findRunningStartedBefore(any(LocalDateTime.class))).thenReturn(List.of());
    }

    private static UnidadRest dir3Unit(String code, String name, String cooficial, String parent, int level, String state, int version) {
        UnidadRest unit = new UnidadRest();
        unit.setCodigo(code);
        unit.setDenominacion(name);
        unit.setDenominacionCooficial(cooficial);
        unit.setCodUnidadSuperior(parent);
        unit.setNivelJerarquico(level);
        unit.setCodigoEstadoEntidad(state);
        unit.setVersion(version);
        return unit;
    }

    private static AdmUnit savedUnit(Long id, String code, String name, int level) {
        AdmUnit unit = new AdmUnit();
        unit.setId(id);
        unit.setCode(code);
        unit.setName(name);
        unit.setNameCooficial("Nom " + name);
        unit.setParentCode(ROOT);
        unit.setLevel(level);
        unit.setState("V");
        unit.setVersion(1);
        return unit;
    }

    private AdmUnitSync lastClosedSync() {
        ArgumentCaptor<AdmUnitSync> captor = ArgumentCaptor.forClass(AdmUnitSync.class);
        verify(admUnitSyncRepository, org.mockito.Mockito.atLeastOnce()).update(captor.capture());
        return captor.getValue();
    }

    @Test
    void synchronize_goesWell_registersTheStartThenTheChangesTheDifferencesAndTheEndAsOk() {
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of(
                dir3Unit(ROOT, "Gobierno", "Govern", "A99999999", 1, "V", 1),
                dir3Unit("NEW", "Nueva", "Nova", ROOT, 2, "V", 1),
                dir3Unit("MOD", "Modificada", "Modificada", ROOT, 2, "E", 2)));
        when(admUnitRepository.findAll()).thenReturn(List.of(
                savedUnit(1L, ROOT, "Gobierno", 1), savedUnit(2L, "MOD", "Modificada", 2), savedUnit(3L, "GONE", "Eliminada", 2)));
        // the saved root unit is not equal to the one of DIR3CAIB (its parent and names differ), which is a modification too
        LocalDateTime before = LocalDateTime.now();

        AdmUnitSyncOutputDTO result = facade.synchronize(AdmUnitSyncType.MANUAL, "admin");

        assertEquals(AdmUnitSyncResult.OK, result.getResult());
        assertEquals(5L, result.getId());
        assertEquals(AdmUnitSyncType.MANUAL, result.getType());
        assertEquals("admin", result.getExecutedBy());
        assertEquals(1, result.getAddedCount());
        assertEquals(2, result.getModifiedCount());
        assertEquals(1, result.getRemovedCount());
        assertNull(result.getFailureReason());
        assertNotNull(result.getStartedAt());
        assertNotNull(result.getFinishedAt());
        assertTrue(!result.getStartedAt().isBefore(before) && !result.getFinishedAt().isBefore(result.getStartedAt()));

        ArgumentCaptor<AdmUnitSync> created = ArgumentCaptor.forClass(AdmUnitSync.class);
        InOrder order = inOrder(admUnitSyncRepository, dir3CaibClient, admUnitRepository);
        order.verify(admUnitSyncRepository).create(created.capture());
        order.verify(dir3CaibClient).getTree(ROOT, true);
        order.verify(admUnitRepository).insertAll(anyCollectionOfUnits());
        order.verify(admUnitRepository).updateAll(anyCollectionOfUnits());
        order.verify(admUnitRepository).deleteByCodes(anyCollectionOfCodes());
        order.verify(admUnitSyncRepository).createDiffs(anyList());
        order.verify(admUnitSyncRepository).update(any(AdmUnitSync.class));
        assertEquals(AdmUnitSyncType.MANUAL, created.getValue().getType());
        assertEquals("admin", created.getValue().getExecutedBy());
    }

    @Test
    void synchronize_goesWell_appliesExactlyWhatTheCalculatorDecided() {
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of(
                dir3Unit(ROOT, "Gobierno", "Nom Gobierno", ROOT, 1, "V", 1),
                dir3Unit("NEW", "Nueva", "Nova", ROOT, 2, "V", 1)));
        AdmUnit root = savedUnit(1L, ROOT, "Gobierno", 1);
        when(admUnitRepository.findAll()).thenReturn(List.of(root, savedUnit(3L, "GONE", "Eliminada", 2)));

        facade.synchronize(AdmUnitSyncType.AUTOMATED, "SYSTEM_USER");

        ArgumentCaptor<Collection<AdmUnit>> inserted = ArgumentCaptor.captor();
        verify(admUnitRepository).insertAll(inserted.capture());
        assertEquals(List.of("NEW"), inserted.getValue().stream().map(AdmUnit::getCode).toList());
        verify(admUnitRepository).deleteByCodes(List.of("GONE"));
        ArgumentCaptor<List<AdmUnitSyncDiff>> diffs = ArgumentCaptor.captor();
        verify(admUnitSyncRepository).createDiffs(diffs.capture());
        assertEquals(2, diffs.getValue().size());
        assertTrue(diffs.getValue().stream().allMatch(diff -> Long.valueOf(5L).equals(diff.getSyncId())));
        assertEquals(List.of(AdmUnitDiffType.ADDED, AdmUnitDiffType.REMOVED), diffs.getValue().stream().map(AdmUnitSyncDiff::getType).toList());
    }

    @Test
    void synchronize_dir3CaibUnavailable_registersTheStartAndTheKoWithReasonAndLeavesTheUnitsAlone() {
        BusinessRuleException unavailable = new BusinessRuleException(Constants.ERR_ADMUNIT_DIR3_UNAVAILABLE);
        when(dir3CaibClient.getTree(ROOT, true)).thenThrow(unavailable);

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertSame(unavailable, thrown);
        AdmUnitSync closed = lastClosedSync();
        assertEquals(AdmUnitSyncResult.KO, closed.getResult());
        assertTrue(closed.getFailureReason().contains(Constants.ERR_ADMUNIT_DIR3_UNAVAILABLE));
        assertNotNull(closed.getStartedAt());
        assertNotNull(closed.getFinishedAt());
        verifyUnitsUntouched();
    }

    @Test
    void synchronize_emptyTree_isKoAndDoesNotDeleteEveryUnit() {
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of());

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertEquals(Constants.ERR_ADMUNIT_SYNC_FAILED, thrown.getMessage());
        AdmUnitSync closed = lastClosedSync();
        assertEquals(AdmUnitSyncResult.KO, closed.getResult());
        assertEquals("DIR3CAIB returned no units", closed.getFailureReason());
        verifyUnitsUntouched();
    }

    @Test
    void synchronize_treeWithoutTheRootUnit_isKo() {
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of(dir3Unit("OTHER", "Otra", "Altra", ROOT, 2, "V", 1)));

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertEquals(Constants.ERR_ADMUNIT_SYNC_FAILED, thrown.getMessage());
        assertEquals("DIR3CAIB did not return the root unit " + ROOT, lastClosedSync().getFailureReason());
        verifyUnitsUntouched();
    }

    @Test
    void synchronize_theTokenToCallDir3CannotBeObtained_isKoWithItsOwnReason() {
        when(dir3CaibClient.getTree(ROOT, true)).thenThrow(new ServiceAccountTokenException("The integration account is not configured"));

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.AUTOMATED, "SYSTEM"));

        assertEquals(Constants.ERR_ADMUNIT_SYNC_FAILED, thrown.getMessage());
        assertEquals("The token to call DIR3CAIB could not be obtained (The integration account is not configured)",
                lastClosedSync().getFailureReason());
        verifyUnitsUntouched();
    }

    @Test
    void synchronize_applyingTheChangesFails_isKoWithoutCountersAndThrowsTheGenericError() {
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of(
                dir3Unit(ROOT, "Gobierno", "Govern", "A99999999", 1, "V", 1),
                dir3Unit("NEW", "Nueva", "Nova", ROOT, 2, "V", 1)));
        when(admUnitRepository.findAll()).thenReturn(List.of());
        org.mockito.Mockito.doThrow(new QueryTimeoutException("ORA-01013")).when(admUnitRepository).insertAll(any());

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertEquals(Constants.ERR_ADMUNIT_SYNC_FAILED, thrown.getMessage());
        AdmUnitSync closed = lastClosedSync();
        assertEquals(AdmUnitSyncResult.KO, closed.getResult());
        assertEquals("Applying the changes failed: QueryTimeoutException: ORA-01013", closed.getFailureReason());
        assertNull(closed.getAddedCount());
        assertNull(closed.getModifiedCount());
        assertNull(closed.getRemovedCount());
        assertNotNull(closed.getFinishedAt());
        verify(admUnitSyncRepository, never()).createDiffs(anyList());
    }

    @Test
    void synchronize_anotherOneIsRunning_isRefusedWithoutQueryingDir3Caib() {
        when(admUnitSyncRepository.create(any(AdmUnitSync.class))).thenThrow(new DataIntegrityViolationException("INV_ADM_UNIT_SYNC_RUN_UK_I"));

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertEquals(Constants.ERR_ADMUNIT_SYNC_IN_PROGRESS, thrown.getMessage());
        verify(dir3CaibClient, never()).getTree(any(), anyBoolean());
        verifyUnitsUntouched();
    }

    @Test
    void synchronize_aRunningOneThatIsTooOld_isClosedAsKoBeforeStarting() {
        AdmUnitSync dead = new AdmUnitSync();
        dead.setId(2L);
        dead.setStartedAt(LocalDateTime.now().minusHours(3));
        dead.setResult(AdmUnitSyncResult.RUNNING);
        when(admUnitSyncRepository.findRunningStartedBefore(any(LocalDateTime.class))).thenReturn(List.of(dead));
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of(dir3Unit(ROOT, "Gobierno", "Govern", "A99999999", 1, "V", 1)));
        when(admUnitRepository.findAll()).thenReturn(List.of());

        facade.synchronize(AdmUnitSyncType.MANUAL, "admin");

        assertEquals(AdmUnitSyncResult.KO, dead.getResult());
        assertNotNull(dead.getFinishedAt());
        assertTrue(dead.getFailureReason().startsWith("Interrupted"));
        InOrder order = inOrder(admUnitSyncRepository);
        order.verify(admUnitSyncRepository).update(same(dead));
        order.verify(admUnitSyncRepository).create(any(AdmUnitSync.class));
        ArgumentCaptor<LocalDateTime> cutoff = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(admUnitSyncRepository).findRunningStartedBefore(cutoff.capture());
        assertTrue(cutoff.getValue().isBefore(LocalDateTime.now().minusMinutes(9)));
    }

    @Test
    void synchronize_closingTheFailureAlsoFails_theOriginalFailureIsTheOneThatIsThrown() {
        BusinessRuleException unavailable = new BusinessRuleException(Constants.ERR_ADMUNIT_DIR3_UNAVAILABLE);
        when(dir3CaibClient.getTree(ROOT, true)).thenThrow(unavailable);
        when(admUnitSyncRepository.update(any(AdmUnitSync.class))).thenThrow(new QueryTimeoutException("database down"));

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertSame(unavailable, thrown);
    }

    @Test
    void synchronize_aVeryLongFailureReason_isCutToWhatTheColumnKeeps() {
        when(dir3CaibClient.getTree(ROOT, true)).thenReturn(List.of(dir3Unit(ROOT, "Gobierno", "Govern", "A99999999", 1, "V", 1)));
        when(admUnitRepository.findAll()).thenReturn(List.of());
        org.mockito.Mockito.doThrow(new IllegalArgumentException("x".repeat(6000))).when(admUnitRepository).insertAll(any());

        assertThrows(BusinessRuleException.class, () -> facade.synchronize(AdmUnitSyncType.MANUAL, "admin"));

        assertEquals(4000, lastClosedSync().getFailureReason().length());
    }

    @Test
    void getLast_noneEverLaunched_returnsNull() {
        when(admUnitSyncRepository.findLast()).thenReturn(null);

        assertNull(facade.getLast());
    }

    @Test
    void getLast_returnsTheMappedExecutionWhateverItsResult() {
        AdmUnitSync running = new AdmUnitSync();
        running.setId(9L);
        running.setType(AdmUnitSyncType.AUTOMATED);
        running.setResult(AdmUnitSyncResult.RUNNING);
        running.setStartedAt(LocalDateTime.of(2026, 11, 19, 10, 0));
        when(admUnitSyncRepository.findLast()).thenReturn(running);

        AdmUnitSyncOutputDTO result = facade.getLast();

        assertEquals(9L, result.getId());
        assertEquals(AdmUnitSyncResult.RUNNING, result.getResult());
        assertEquals(AdmUnitSyncType.AUTOMATED, result.getType());
        assertNull(result.getFinishedAt());
    }

    @Test
    void getDifferences_unknownExecution_throwsNotFound() {
        when(admUnitSyncRepository.findById(77L)).thenReturn(null);

        BusinessRuleException thrown = assertThrows(BusinessRuleException.class, () -> facade.getDifferences(77L, null, PageRequest.of(0, 10)));

        assertEquals(Constants.ERR_ADMUNIT_SYNC_NOT_FOUND, thrown.getMessage());
        verify(admUnitSyncRepository, never()).findDiffs(any(), any(), any());
    }

    @Test
    void getDifferences_withoutSort_isOrderedByIdAndPassesTheTypeFilter() {
        when(admUnitSyncRepository.findById(5L)).thenReturn(new AdmUnitSync());
        AdmUnitSyncDiff diff = new AdmUnitSyncDiff();
        diff.setUnitCode("A");
        diff.setUnitName("Nom A");
        diff.setType(AdmUnitDiffType.ADDED);
        when(admUnitSyncRepository.findDiffs(eq(5L), eq(AdmUnitDiffType.ADDED), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(diff)));

        Page<AdmUnitSyncDiffOutputDTO> result = facade.getDifferences(5L, AdmUnitDiffType.ADDED, PageRequest.of(2, 25));

        assertEquals("A", result.getContent().get(0).getUnitCode());
        assertEquals(AdmUnitDiffType.ADDED, result.getContent().get(0).getType());
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(admUnitSyncRepository).findDiffs(eq(5L), eq(AdmUnitDiffType.ADDED), captor.capture());
        assertEquals(2, captor.getValue().getPageNumber());
        assertEquals(25, captor.getValue().getPageSize());
        assertEquals(Sort.by("id"), captor.getValue().getSort());
    }

    @Test
    void getDifferences_withSort_keepsTheSortOfTheRequest() {
        when(admUnitSyncRepository.findById(5L)).thenReturn(new AdmUnitSync());
        when(admUnitSyncRepository.findDiffs(eq(5L), any(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));
        Pageable requested = PageRequest.of(0, 10, Sort.by("unitCode"));

        facade.getDifferences(5L, null, requested);

        verify(admUnitSyncRepository).findDiffs(5L, null, requested);
    }

    private void verifyUnitsUntouched() {
        verify(admUnitRepository, never()).insertAll(any());
        verify(admUnitRepository, never()).updateAll(any());
        verify(admUnitRepository, never()).deleteByCodes(any());
        verify(admUnitSyncRepository, never()).createDiffs(anyList());
    }

    @SuppressWarnings("unchecked")
    private static Collection<AdmUnit> anyCollectionOfUnits() {
        return any(Collection.class);
    }

    @SuppressWarnings("unchecked")
    private static Collection<String> anyCollectionOfCodes() {
        return any(Collection.class);
    }
}
