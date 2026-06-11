import client from './client';
import type { IPacient, IMedic, IClinica, ILocatie, ISectie, ISpecializare, IProgramare, IFisaMedicala, IProgram, IRaportProgramare, IRezultatAnaliza } from '../types';

const P = { size: 1000, eagerload: true };

// Pacienti
export const getPacienti = () => client.get<IPacient[]>('/api/pacients', { params: P }).then(r => r.data);
export const getPacient = (id: number) => client.get<IPacient>(`/api/pacients/${id}`).then(r => r.data);
export const createPacient = (d: IPacient) => client.post<IPacient>('/api/pacients', d).then(r => r.data);
export const updatePacient = (id: number, d: IPacient) => client.put<IPacient>(`/api/pacients/${id}`, d).then(r => r.data);
export const deletePacient = (id: number) => client.delete(`/api/pacients/${id}`);

// Medici
export const getMedici = () => client.get<IMedic[]>('/api/medics', { params: P }).then(r => r.data);
export const getMedic = (id: number) => client.get<IMedic>(`/api/medics/${id}`).then(r => r.data);
export const createMedic = (d: IMedic) => client.post<IMedic>('/api/medics', d).then(r => r.data);
export const updateMedic = (id: number, d: IMedic) => client.put<IMedic>(`/api/medics/${id}`, d).then(r => r.data);
export const deleteMedic = (id: number) => client.delete(`/api/medics/${id}`);

// Clinici
export const getClinici = () => client.get<IClinica[]>('/api/clinicas', { params: P }).then(r => r.data);
export const getClinica = (id: number) => client.get<IClinica>(`/api/clinicas/${id}`).then(r => r.data);
export const createClinica = (d: IClinica) => client.post<IClinica>('/api/clinicas', d).then(r => r.data);
export const updateClinica = (id: number, d: IClinica) => client.put<IClinica>(`/api/clinicas/${id}`, d).then(r => r.data);
export const deleteClinica = (id: number) => client.delete(`/api/clinicas/${id}`);

// Locatii
export const getLocatii = () => client.get<ILocatie[]>('/api/locaties', { params: P }).then(r => r.data);
export const createLocatie = (d: ILocatie) => client.post<ILocatie>('/api/locaties', d).then(r => r.data);
export const updateLocatie = (id: number, d: ILocatie) => client.put<ILocatie>(`/api/locaties/${id}`, d).then(r => r.data);
export const deleteLocatie = (id: number) => client.delete(`/api/locaties/${id}`);

// Sectii
export const getSectii = () => client.get<ISectie[]>('/api/secties', { params: P }).then(r => r.data);
export const createSectie = (d: ISectie) => client.post<ISectie>('/api/secties', d).then(r => r.data);
export const updateSectie = (id: number, d: ISectie) => client.put<ISectie>(`/api/secties/${id}`, d).then(r => r.data);
export const deleteSectie = (id: number) => client.delete(`/api/secties/${id}`);

// Specializari
export const getSpecializari = () => client.get<ISpecializare[]>('/api/specializares', { params: P }).then(r => r.data);
export const createSpecializare = (d: ISpecializare) => client.post<ISpecializare>('/api/specializares', d).then(r => r.data);
export const updateSpecializare = (id: number, d: ISpecializare) => client.put<ISpecializare>(`/api/specializares/${id}`, d).then(r => r.data);
export const deleteSpecializare = (id: number) => client.delete(`/api/specializares/${id}`);

// Programari
export const getProgramari = () => client.get<IProgramare[]>('/api/programares', { params: P }).then(r => r.data);
export const getProgramare = (id: number) => client.get<IProgramare>(`/api/programares/${id}`).then(r => r.data);
export const createProgramare = (d: IProgramare) => client.post<IProgramare>('/api/programares', d).then(r => r.data);
export const updateProgramare = (id: number, d: IProgramare) => client.put<IProgramare>(`/api/programares/${id}`, d).then(r => r.data);
export const deleteProgramare = (id: number) => client.delete(`/api/programares/${id}`);

// Fise Medicale
export const getFiseMedicale = () => client.get<IFisaMedicala[]>('/api/fisa-medicales', { params: P }).then(r => r.data);
export const getFisaMedicala = (id: number) => client.get<IFisaMedicala>(`/api/fisa-medicales/${id}`).then(r => r.data);
export const createFisaMedicala = (d: IFisaMedicala) => client.post<IFisaMedicala>('/api/fisa-medicales', d).then(r => r.data);
export const updateFisaMedicala = (id: number, d: IFisaMedicala) => client.put<IFisaMedicala>(`/api/fisa-medicales/${id}`, d).then(r => r.data);
export const deleteFisaMedicala = (id: number) => client.delete(`/api/fisa-medicales/${id}`);

// Programe (orar medici)
export const getPrograme = () => client.get<IProgram[]>('/api/programs', { params: P }).then(r => r.data);
export const createProgram = (d: IProgram) => client.post<IProgram>('/api/programs', d).then(r => r.data);
export const updateProgram = (id: number, d: IProgram) => client.put<IProgram>(`/api/programs/${id}`, d).then(r => r.data);
export const deleteProgram = (id: number) => client.delete(`/api/programs/${id}`);

// Rapoarte Programare
export const getRapoarte = () => client.get<IRaportProgramare[]>('/api/raport-programares', { params: P }).then(r => r.data);
export const createRaport = (d: IRaportProgramare) => client.post<IRaportProgramare>('/api/raport-programares', d).then(r => r.data);
export const updateRaport = (id: number, d: IRaportProgramare) => client.put<IRaportProgramare>(`/api/raport-programares/${id}`, d).then(r => r.data);
export const deleteRaport = (id: number) => client.delete(`/api/raport-programares/${id}`);

// Doze medicament
export interface IMedicationDose {
  id: number;
  fisaMedicalaId: number;
  medicament: string;
  oraPlanificata: string;
  oraConfirmata?: string;
  status: 'PENDING' | 'TAKEN' | 'MISSED';
}
export const getMedicationDoses = (pacientId: number) =>
  client.get<IMedicationDose[]>(`/api/medication-doses/pacient/${pacientId}`).then(r => r.data);
export const confirmMedicationDose = (doseId: number) =>
  client.patch<IMedicationDose>(`/api/medication-doses/${doseId}/confirm`).then(r => r.data);

// Analize
export const getMyAnalize = () => client.get<IRezultatAnaliza[]>('/api/analize/rezultate').then(r => r.data);
export const getAnalizePacient = (pacientId: number) => client.get<IRezultatAnaliza[]>(`/api/analize/rezultate/pacient/${pacientId}`).then(r => r.data);
export const deleteAnaliza = (id: number) => client.delete(`/api/analize/rezultate/${id}`);

// Salvare date cont curent
export const saveAccount = (d: { login: string; firstName?: string; lastName?: string; email: string; langKey?: string }) =>
  client.post('/api/account', { langKey: 'ro', ...d }).then(r => r.data);

// Pacient curent (din token)
export const getCurrentPacientByUserId = (_userId: number) =>
  client.get<IPacient>('/api/pacients/me').then(r => r.data);

// Medic după login
export const getMedicByLogin = async (login: string): Promise<IMedic | undefined> => {
  const { data } = await client.get<IMedic[]>('/api/medics', { params: { size: 1000, eagerload: true } });
  return data.find((m: any) => m.user?.login === login);
};

// Programările unui pacient
export const getProgramariPacient = (pacientId: number) =>
  client.get<IProgramare[]>('/api/programares', { params: { 'pacientId.equals': pacientId, size: 1000 } }).then(r => r.data);

// Programările unui medic pe o zi
export const getProgramariMedicZi = (medicId: number, startIso: string, endIso: string) =>
  client.get<IProgramare[]>('/api/programares', {
    params: { 'medicId.equals': medicId, 'dataProgramare.greaterThanOrEqual': startIso, 'dataProgramare.lessThan': endIso, size: 1000, eagerload: true },
  }).then(r => r.data);

// Programările unui medic într-o perioadă
export const getProgramariMedicPerioad = (medicId: number, startIso: string, endIso: string) =>
  client.get<IProgramare[]>('/api/programares', {
    params: { 'medicId.equals': medicId, 'dataProgramare.greaterThanOrEqual': startIso, 'dataProgramare.lessThan': endIso, size: 1000, eagerload: true },
  }).then(r => r.data);

// Creare programare
export const createAppointment = (d: IProgramare) =>
  client.post<IProgramare>('/api/programares', d).then(r => r.data);

// Anulare programare (via notificări)
export const cancelAppointment = (id: number) =>
  client.post(`/api/notificari/anulare/${id}`);

// Programe medic (orar disponibilitate)
export const getProgrameMedic = (medicId: number, locatieId: number) =>
  client.get<IProgram[]>('/api/programs', { params: { 'medicId.equals': medicId, 'locatieId.equals': locatieId, size: 1000 } }).then(r => r.data);

// Locatii ale unei clinici
export const getLocatiiByClinica = (clinicaId: number) =>
  client.get<ILocatie[]>('/api/locaties', { params: { 'cliniciId.equals': clinicaId, size: 1000 } }).then(r => r.data);

// Medici disponibili cu filtre
export const getMediciFiltered = (params: { clinicaId?: number; sectieId?: number; disponibil?: boolean }) => {
  const p: any = { size: 1000, eagerload: true };
  if (params.clinicaId) p['clinicaId'] = params.clinicaId;
  if (params.sectieId) p['sectieId'] = params.sectieId;
  if (typeof params.disponibil === 'boolean') p['disponibil.equals'] = params.disponibil;
  return client.get<IMedic[]>('/api/medics', { params: p }).then(r => r.data);
};
