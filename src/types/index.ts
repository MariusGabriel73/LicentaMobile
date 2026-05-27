export type ProgramareStatus = 'ACTIVA' | 'ANULATA' | 'FINALIZATA';
export type StareAnaliza = 'NORMAL' | 'ANORMAL' | 'LIMITA' | 'NECUNOSCUT';

export interface IUser { id?: number; login?: string; firstName?: string; lastName?: string; email?: string; }
export interface ILocatie { id?: number; oras?: string; adresa?: string; codPostal?: string; }
export interface ISectie { id?: number; nume?: string; }
export interface ISpecializare { id?: number; nume?: string; }
export interface IClinica { id?: number; nume?: string; telefon?: string; email?: string; locatie?: ILocatie; }
export interface IPacient { id?: number; cnp?: string; telefon?: string; dataNasterii?: string; adresa?: string; user?: IUser; }
export interface IMedic { id?: number; gradProfesional?: string; telefon?: string; disponibil?: boolean; user?: IUser; sectie?: ISectie; clinicis?: IClinica[]; specializaris?: ISpecializare[]; }
export interface IProgramare { id?: number; dataProgramare?: string; status?: ProgramareStatus; observatii?: string; pacient?: IPacient; pacientId?: number; medic?: IMedic; medicId?: number; clinica?: IClinica; clinicaId?: number; fisaMedicala?: IFisaMedicala; }
export interface IFisaMedicala { id?: number; diagnostic?: string; tratament?: string; recomandari?: string; dataConsultatie?: string; programare?: IProgramare; }
export interface IProgram { id?: number; ziuaSaptamanii?: string; oraStart?: string; oraFinal?: string; medic?: IMedic; locatie?: ILocatie; }
export interface IRaportProgramare { id?: number; oraProgramata?: string; oraInceputConsultatie?: string; durataConsultatie?: number; programare?: IProgramare; }
export interface IRezultatAnaliza { id?: number; denumire?: string; valoare?: string; unitate?: string; valoareMinima?: string; valoareMaxima?: string; stare?: StareAnaliza; dataUpload?: string; pacientId?: number; }
