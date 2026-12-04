package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.config.BackgroundJobAuthentication;
import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.service.facade.admUnit.AdmUnitSyncService;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import es.caib.invai.back.utils.Constants;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AdmUnitSyncScheduler}: it launches the synchronization as the system, in its own
 * execution type, never lets a failure escape, leaves no authentication behind, and its schedule comes from the
 * cron property.
 */
@ExtendWith(MockitoExtension.class)
class AdmUnitSyncSchedulerTest {

    @Mock
    private AdmUnitSyncService admUnitSyncService;

    @InjectMocks
    private AdmUnitSyncScheduler scheduler;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private static AdmUnitSyncOutputDTO okExecution() {
        AdmUnitSyncOutputDTO sync = new AdmUnitSyncOutputDTO();
        sync.setId(7L);
        sync.setType(AdmUnitSyncType.AUTOMATED);
        sync.setResult(AdmUnitSyncResult.OK);
        sync.setAddedCount(1);
        sync.setModifiedCount(2);
        sync.setRemovedCount(3);
        return sync;
    }

    @Test
    void launchSynchronization_launchesAnAutomatedSynchronizationAttributedToTheSystem() {
        when(admUnitSyncService.synchronize(any(), any())).thenReturn(okExecution());

        scheduler.launchSynchronization();

        verify(admUnitSyncService).synchronize(AdmUnitSyncType.AUTOMATED, Constants.SYSTEM_USER_FALLBACK);
    }

    @Test
    void launchSynchronization_runsUnderTheAuthenticationOfTheSystemAndLeavesNoneBehind() {
        AtomicReference<Authentication> seen = new AtomicReference<>();
        when(admUnitSyncService.synchronize(eq(AdmUnitSyncType.AUTOMATED), any())).thenAnswer(invocation -> {
            seen.set(SecurityContextHolder.getContext().getAuthentication());
            return okExecution();
        });

        scheduler.launchSynchronization();

        BackgroundJobAuthentication authentication = assertInstanceOf(BackgroundJobAuthentication.class, seen.get());
        assertTrue(authentication.isSystem());
        assertEquals(Constants.SYSTEM_USER_FALLBACK, authentication.getPrincipal());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void launchSynchronization_aSynchronizationThatCannotRun_doesNotEscapeAndLeavesNoAuthenticationBehind() {
        when(admUnitSyncService.synchronize(any(), any())).thenThrow(new BusinessRuleException(Constants.ERR_ADMUNIT_SYNC_IN_PROGRESS));

        assertDoesNotThrow(scheduler::launchSynchronization);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void launchSynchronization_anUnexpectedFailureDoesNotEscapeSoTheNextRunStillHappens() {
        when(admUnitSyncService.synchronize(any(), any())).thenThrow(new IllegalStateException("boom"));

        assertDoesNotThrow(scheduler::launchSynchronization);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void launchSynchronization_isScheduledByTheCronProperty() throws NoSuchMethodException {
        Scheduled scheduled = AdmUnitSyncScheduler.class.getMethod("launchSynchronization").getAnnotation(Scheduled.class);

        assertNotNull(scheduled);
        // the property has no default: the templates give it "-", the value with which Spring does not schedule anything
        assertEquals("${es.caib.invai.admunit.sync.cron}", scheduled.cron());
        assertEquals("Europe/Madrid", scheduled.zone());
    }
}
