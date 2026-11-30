'use client';

import { BodyLong, Box, Button, ErrorMessage, Heading, Link, VStack } from '@navikt/ds-react';

import { lesSamtykkevisning } from '../types/Samtykkesvar.ts';
import { formaterLangDato } from '../utils/dato.ts';
import { useEndreSamtykke } from '../samtykke/useEndreSamtykke.ts';
import { useHentSamtykke } from '../samtykke/useHentSamtykke.ts';
import * as eksternTekster from '../../_ekstern/samtykke/tekster.ts';
import * as internTekster from '../../_intern/samtykke/tekster.ts';
import BekreftSamtykkeKnapp from './BekreftSamtykkeKnapp.tsx';
import { ChatIcon } from '@navikt/aksel-icons';
import { ApiError } from '@navikt/toi-next-frontend';
import { useAktivBruker } from '../../_intern/modia/hentAktivBruker.ts';

interface Props {
    stillingsId: string;
    innlogget: boolean;
    personvernlenke: string;
    visSpørsmålsboks: boolean;
    erVeileder: boolean;
    ident?: string;
}

const KontaktVeileder = () => (
    <div className="flex items-center gap-3">
        <ChatIcon aria-hidden className="text-2xl shrink-0" />
        <BodyLong>Kontakt veilederen din i dialogen i aktivitetsplanen.</BodyLong>
    </div>
);

const Spørsmålsboks = () => (
    <Box
        as="section"
        aria-label="Spørsmål om stillingen"
        padding="space-16"
        background="accent-soft"
        borderColor="info-subtle"
        borderWidth="1"
        borderRadius="8"
    >
        <VStack gap="space-12">
            <Heading level="2" size="small">
                Har du spørsmål om stillingen?
            </Heading>
            <KontaktVeileder />
        </VStack>
    </Box>
);

const Samtykkeboks = ({
    stillingsId,
    innlogget,
    personvernlenke,
    visSpørsmålsboks,
    erVeileder,
    ident,
}: Props) => {
    const {
        data: samtykke,
        isLoading,
        isValidating,
        error: hentFeil,
        mutate,
    } = useHentSamtykke(stillingsId, innlogget, erVeileder, ident);
    const {
        endreSamtykke,
        trekkSamtykke,
        isMutating,
        error: lagreFeil,
    } = useEndreSamtykke(stillingsId, erVeileder, ident);
    const tekster = erVeileder ? internTekster : eksternTekster;
    const status = lesSamtykkevisning(samtykke);
    const samtykkeGitt = samtykke?.svar?.harSvartJa
        ? formaterLangDato(samtykke.svar.svarTidspunkt)
        : undefined;
    const venter = isMutating || isValidating;
    const harAktivForespørsel =
        innlogget &&
        !isLoading &&
        !hentFeil &&
        status !== 'INGEN_FORESPØRSEL' &&
        status !== 'AVBRUTT_FORESPØRSEL';
    const visSpørsmål =
        !erVeileder && (!innlogget || (!isLoading && !hentFeil && status === 'INGEN_FORESPØRSEL'));
    const ingenAktivBruker = hentFeil instanceof ApiError && hentFeil.status === 409;

    if (!visSpørsmålsboks && (visSpørsmål || isLoading)) {
        return null;
    }

    return (
        <Box
            as="section"
            aria-label="Samtykke til deling av CV"
            padding="space-16"
            background="accent-soft"
            borderColor="info-subtle"
            borderWidth="1"
            borderRadius="8"
        >
            <VStack gap="space-12">
                <Heading level="2" size="small">
                    {tekster.headingtekst(status)}
                </Heading>
                <div aria-live="polite">
                    {visSpørsmål ? (
                        <KontaktVeileder />
                    ) : isLoading ? (
                        <BodyLong>Henter status...</BodyLong>
                    ) : hentFeil ? null : (
                        <BodyLong>{tekster.samtykketekst(status, samtykkeGitt)}</BodyLong>
                    )}
                    {innlogget && isMutating && <BodyLong>Lagrer endringen...</BodyLong>}
                </div>
                {harAktivForespørsel && (
                    <BodyLong>
                        <Link href={personvernlenke}>
                            Her kan du lese mer om å dele CV-en med arbeidsgiver
                        </Link>
                    </BodyLong>
                )}
                {!visSpørsmål &&
                    (hentFeil ? (
                        <>
                            <ErrorMessage showIcon role="alert">
                                {ingenAktivBruker
                                    ? 'Velg en bruker i Modia for å se samtykkestatusen.'
                                    : tekster.hentFeiltekst}
                            </ErrorMessage>
                            {!ingenAktivBruker && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    disabled={venter}
                                    onClick={() => void mutate()}
                                >
                                    Prøv igjen
                                </Button>
                            )}
                        </>
                    ) : (
                        !isLoading &&
                        (status === 'SAMTYKKET' ? (
                            <BekreftSamtykkeKnapp
                                handling="TREKK"
                                disabled={venter}
                                onBekreft={trekkSamtykke}
                                erVeileder={erVeileder}
                            />
                        ) : status === 'UBESVART' ? (
                            <>
                                <BodyLong>
                                    {erVeileder
                                        ? internTekster.ubesvartSpørsmål
                                        : eksternTekster.ubesvartSpørsmål}
                                </BodyLong>
                                <BekreftSamtykkeKnapp
                                    handling="JA"
                                    disabled={venter}
                                    onBekreft={() => endreSamtykke('JA')}
                                    erVeileder={erVeileder}
                                />
                                <BekreftSamtykkeKnapp
                                    handling="NEI"
                                    disabled={venter}
                                    onBekreft={() => endreSamtykke('NEI')}
                                    erVeileder={erVeileder}
                                />
                            </>
                        ) : null)
                    ))}
                {innlogget && lagreFeil && (
                    <ErrorMessage showIcon role="alert">
                        Vi kunne ikke lagre endringen. Prøv igjen.
                    </ErrorMessage>
                )}
            </VStack>
        </Box>
    );
};

const SamtykkeForAktivBruker = (props: Props) => {
    const { data, error, isLoading, isValidating, mutate, generasjon } = useAktivBruker();
    if (isLoading || isValidating) {
        return <BodyLong>Henter status...</BodyLong>;
    }
    if (error) {
        return (
            <>
                <ErrorMessage showIcon role="alert">
                    Vi kunne ikke hente samtykkestatusen til brukeren. Prøv igjen.
                </ErrorMessage>
                <Button type="button" variant="secondary" onClick={() => void mutate()}>
                    Prøv igjen
                </Button>
            </>
        );
    }
    if (!data?.aktivBruker) {
        return (
            <ErrorMessage showIcon role="alert">
                Velg en bruker i Modia for å se samtykkestatusen.
            </ErrorMessage>
        );
    }
    return (
        <Samtykkeboks
            key={`${generasjon}:${data.aktivBruker}`}
            {...props}
            ident={data.aktivBruker}
        />
    );
};

const SamtykkeCvDeling = ({
    stillingsId,
    innlogget,
    personvernlenke,
    visSamtykke,
    visSpørsmålsboks,
    erVeileder,
}: Props & { visSamtykke: boolean }) => {
    if (!visSamtykke) {
        return visSpørsmålsboks ? <Spørsmålsboks /> : null;
    }

    if (erVeileder && innlogget) {
        return (
            <SamtykkeForAktivBruker
                stillingsId={stillingsId}
                innlogget={innlogget}
                personvernlenke={personvernlenke}
                visSpørsmålsboks={visSpørsmålsboks}
                erVeileder={erVeileder}
            />
        );
    }

    return (
        <Samtykkeboks
            stillingsId={stillingsId}
            innlogget={innlogget}
            personvernlenke={personvernlenke}
            visSpørsmålsboks={visSpørsmålsboks}
            erVeileder={erVeileder}
        />
    );
};

export default SamtykkeCvDeling;
