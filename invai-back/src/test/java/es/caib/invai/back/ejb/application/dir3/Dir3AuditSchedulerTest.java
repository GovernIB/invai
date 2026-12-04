package es.caib.invai.back.ejb.application.dir3;

import es.caib.invai.back.interna.application.dir3.DTO.Dir3MismatchAuditStatusOutputDTO;
import es.caib.invai.back.service.facade.application.dir3.Dir3BackgroundAuditService;
import es.caib.invai.back.service.model.application.dir3.Dir3MismatchAuditState;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link Dir3AuditScheduler}: it only triggers the audit, never lets a failure escape, and its
 * schedule is switched off unless the cron property says otherwise.
 */
@ExtendWith(MockitoExtension.class)
class Dir3AuditSchedulerTest {

    @Mock
    private Dir3BackgroundAuditService dir3BackgroundAuditService;

    @InjectMocks
    private Dir3AuditScheduler scheduler;

    @Test
    void launchAudit_launchesTheScheduledAudit() {
        when(dir3BackgroundAuditService.startScheduled()).thenReturn(Dir3MismatchAuditStatusOutputDTO.builder()
                .state(Dir3MismatchAuditState.RUNNING).startedBy("SYSTEM").startedAt(LocalDateTime.now()).build());

        scheduler.launchAudit();

        verify(dir3BackgroundAuditService).startScheduled();
    }

    @Test
    void launchAudit_aFailureDoesNotEscapeSoTheNextRunStillHappens() {
        when(dir3BackgroundAuditService.startScheduled()).thenThrow(new IllegalStateException("boom"));

        assertDoesNotThrow(scheduler::launchAudit);
    }

    @Test
    void launchAudit_isScheduledByTheCronProperty() throws NoSuchMethodException {
        Scheduled scheduled = Dir3AuditScheduler.class.getMethod("launchAudit").getAnnotation(Scheduled.class);

        assertNotNull(scheduled);
        // the property has no default: the templates give it "-", the value with which Spring does not schedule anything
        assertEquals("${es.caib.invai.dir3.audit.cron}", scheduled.cron());
        assertEquals("Europe/Madrid", scheduled.zone());
    }
}
