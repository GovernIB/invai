package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collection;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for the operations of {@link AdmUnitRepositoryAdapter} that the synchronization uses to
 * write the units, with the Spring Data repository mocked and the mapper real. That a failure of the
 * database is propagated is covered, for every adapter, by {@code RepositoryAdaptersDataAccessErrorTest}.
 */
@ExtendWith(MockitoExtension.class)
class AdmUnitRepositoryAdapterTest {

    @Mock
    private AdmUnitJPARepository admUnitJPARepository;

    @Spy
    private AdmUnitMapper admUnitMapper = Mappers.getMapper(AdmUnitMapper.class);

    @InjectMocks
    private AdmUnitRepositoryAdapter adapter;

    private static AdmUnit model(Long id, String code, String name, int level) {
        AdmUnit admUnit = new AdmUnit();
        admUnit.setId(id);
        admUnit.setCode(code);
        admUnit.setName(name);
        admUnit.setParentCode("ROOT");
        admUnit.setLevel(level);
        admUnit.setState("V");
        admUnit.setVersion(1);
        return admUnit;
    }

    private static AdmUnitEntity entity(Long id, String code, String name, int level) {
        AdmUnitEntity entity = new AdmUnitEntity();
        entity.setId(id);
        entity.setCode(code);
        entity.setName(name);
        entity.setLevel(level);
        entity.setState("V");
        entity.setVersion(1);
        return entity;
    }

    @Test
    void insertAll_savesANewEntityPerUnitWithoutIdentifier() {
        adapter.insertAll(List.of(model(null, "A", "Uno", 2), model(null, "B", "Dos", 3)));

        ArgumentCaptor<Iterable<AdmUnitEntity>> captor = ArgumentCaptor.captor();
        verify(admUnitJPARepository).saveAll(captor.capture());
        List<AdmUnitEntity> saved = (List<AdmUnitEntity>) captor.getValue();
        assertEquals(List.of("A", "B"), saved.stream().map(AdmUnitEntity::getCode).toList());
        assertEquals(List.of("Uno", "Dos"), saved.stream().map(AdmUnitEntity::getName).toList());
        assertEquals(List.of(2, 3), saved.stream().map(AdmUnitEntity::getLevel).toList());
        assertEquals(2, saved.stream().filter(e -> e.getId() == null).count());
    }

    @Test
    void updateAll_copiesTheNewValuesOntoTheSavedEntitiesFoundByCodeAndKeepsTheirIdentifier() {
        AdmUnitEntity savedA = entity(10L, "A", "Old", 2);
        AdmUnitEntity savedB = entity(11L, "B", "Same", 3);
        when(admUnitJPARepository.findByCodeInAndDeletedAtIsNull(any())).thenReturn(List.of(savedA, savedB));
        AdmUnit newA = model(10L, "A", "New", 4);

        adapter.updateAll(List.of(newA));

        assertEquals("New", savedA.getName());
        assertEquals(4, savedA.getLevel());
        assertEquals(10L, savedA.getId());
        assertEquals("Same", savedB.getName());
        verify(admUnitJPARepository).findByCodeInAndDeletedAtIsNull(List.of("A"));
        ArgumentCaptor<Collection<AdmUnitEntity>> captor = ArgumentCaptor.captor();
        verify(admUnitJPARepository).saveAll(captor.capture());
    }

    @Test
    void deleteByCodes_deletesThoseCodes() {
        adapter.deleteByCodes(List.of("A", "B"));

        verify(admUnitJPARepository).deleteByCodeIn(List.of("A", "B"));
    }
}
