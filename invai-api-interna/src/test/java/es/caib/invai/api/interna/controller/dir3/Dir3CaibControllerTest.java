package es.caib.invai.api.interna.controller.dir3;

import es.caib.invai.api.interna.exception.IntegrationUnavailableException;
import es.caib.invai.api.interna.rest.dir3.Dir3CaibClient;
import es.caib.invai.api.interna.rest.dir3.UnidadRest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link Dir3CaibController}.
 */
@ExtendWith(MockitoExtension.class)
class Dir3CaibControllerTest {

    @Mock
    private Dir3CaibClient dir3CaibClient;

    @Test
    void getTree_delegatesToTheClientAndReturnsItsResult() {
        UnidadRest unidad = new UnidadRest();
        unidad.setCodigo("A04003003");
        when(dir3CaibClient.getTree("A04003003", true)).thenReturn(List.of(unidad));

        Dir3CaibController controller = new Dir3CaibController(dir3CaibClient);
        List<UnidadRest> result = controller.getTree("A04003003", true);

        assertEquals(1, result.size());
        assertEquals("A04003003", result.get(0).getCodigo());
        verify(dir3CaibClient).getTree("A04003003", true);
    }

    @Test
    void getTree_dir3CaibUnavailable_theFailureReachesTheCaller() {
        when(dir3CaibClient.getTree("A04003003", true)).thenThrow(new IntegrationUnavailableException("DIR3CAIB unavailable", new RuntimeException()));

        Dir3CaibController controller = new Dir3CaibController(dir3CaibClient);

        assertThrows(IntegrationUnavailableException.class, () -> controller.getTree("A04003003", true));
    }
}
