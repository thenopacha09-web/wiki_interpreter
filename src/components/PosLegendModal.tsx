import React from "react";
import { AppLanguage } from "../types";

interface PosLegendModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: AppLanguage;
}

interface PosEntry {
  abbr: string;
  nameEng: string;
  nameSpa: string;
  descEng: string;
  descSpa: string;
  exampleEng: string;
  exampleSpa: string;
  category: "Part of Speech" | "Grammatical Phrase" | "Specialized Register";
}

const POS_ENTRIES: PosEntry[] = [
  {
    abbr: "N.",
    nameEng: "Noun",
    nameSpa: "Sustantivo",
    descEng: "A word that represents a person, place, thing, or abstract legal/clinical concept.",
    descSpa: "Palabra que designa a una persona, lugar, objeto, entidad jurídica o concepto clínico.",
    exampleEng: "Subpoena, Arraignment, Plaintiff, Stethoscope, Escrow",
    exampleSpa: "Citación, Lectura de cargos, Demandante, Estetoscopio, Fideicomiso",
    category: "Part of Speech",
  },
  {
    abbr: "N. PHRASE",
    nameEng: "Noun Phrase",
    nameSpa: "Frase Nominal / Sintagma Nominal",
    descEng: "A multi-word phrase centered around a head noun functioning as a single conceptual unit.",
    descSpa: "Grupo de palabras estructurado en torno a un sustantivo que actúa como una unidad semántica.",
    exampleEng: "Bench Trial, Informed Consent, Escrow Account, Plea Bargain",
    exampleSpa: "Juicio sin jurado, Consentimiento informado, Cuenta de plica, Acuerdo declaratorio",
    category: "Grammatical Phrase",
  },
  {
    abbr: "V.",
    nameEng: "Verb",
    nameSpa: "Verbo",
    descEng: "A word that denotes an action, proceeding, process, or state of being.",
    descSpa: "Palabra que expresa una acción, acto procesal, procedimiento o estado.",
    exampleEng: "Arraign, Subpoena, Triage, Underwrite, Plead, Discharge",
    exampleSpa: "Instruir de cargos, Citar, Clasificar (urgencias), Suscribir, Declararse",
    category: "Part of Speech",
  },
  {
    abbr: "V. PHRASE",
    nameEng: "Verb Phrase",
    nameSpa: "Frase Verbal / Locución Verbal",
    descEng: "A verbal locution consisting of a verb and its complements functioning as a single predicate.",
    descSpa: "Combinación de un verbo con complementos o preposiciones que forma una unidad predicativa.",
    exampleEng: "Enter a plea, Waive rights, Run a code, File an appeal",
    exampleSpa: "Declararse culpable/no culpable, Renunciar a derechos, Interponer recurso",
    category: "Grammatical Phrase",
  },
  {
    abbr: "ADJ.",
    nameEng: "Adjective",
    nameSpa: "Adjetivo",
    descEng: "A word that qualifies or describes a noun to specify its attributes or status.",
    descSpa: "Palabra que califica o determina a un sustantivo para precisar su estado o condición.",
    exampleEng: "Non-custodial, Pre-existing, Insolvent, Rebuttable, Ambulatory",
    exampleSpa: "Sin custodia, Preexistente, Insolvente, Refutable, Ambulatorio",
    category: "Part of Speech",
  },
  {
    abbr: "ADV.",
    nameEng: "Adverb",
    nameSpa: "Adverbio",
    descEng: "A word that modifies a verb, adjective, or legal clause to indicate manner, degree, or time.",
    descSpa: "Palabra que modifica a un verbo, adjetivo u oración procesal para indicar modo, tiempo o grado.",
    exampleEng: "Forthwith, Knowingly, Concurrently, Maliciously",
    exampleSpa: "De inmediato / Sin demora, A sabiendas, De forma concurrente, Con dolo",
    category: "Part of Speech",
  },
  {
    abbr: "PREP. PHRASE",
    nameEng: "Prepositional Phrase",
    nameSpa: "Frase Preposicional / Locución",
    descEng: "A phrase beginning with a preposition establishing legal conditions or relational status.",
    descSpa: "Locución encabezada por preposición que establece condiciones jurídicas o relaciones formales.",
    exampleEng: "On behalf of, In accordance with, Under oath, Ex officio",
    exampleSpa: "En representación de, De conformidad con, Bajo juramento, De oficio",
    category: "Grammatical Phrase",
  },
  {
    abbr: "IDIOM",
    nameEng: "Idiom / Idiomatic Expression",
    nameSpa: "Modismo / Expresión Idiomática",
    descEng: "A figurative expression whose meaning cannot be deduced literally from the individual words.",
    descSpa: "Expresión fija cuyo significado global es figurado y no se deduce literalmente de las palabras.",
    exampleEng: "Plead the Fifth, Beyond a reasonable doubt, Red tape",
    exampleSpa: "Acogerse a la Quinta Enmienda, Más allá de toda duda razonable, Trámite burocrático",
    category: "Specialized Register",
  },
  {
    abbr: "ACRONYM / ABBR.",
    nameEng: "Acronym or Abbreviation",
    nameSpa: "Acrónimo o Abreviatura",
    descEng: "A shortened form or initials representing an official body, standard, statute, or protocol.",
    descSpa: "Siglas o abreviación técnica de un organismo, protocolo, ley o estándar oficial.",
    exampleEng: "HIPAA, SEC, DNR (Do Not Resuscitate), RSI, USC, CFR",
    exampleSpa: "HIPAA, SEC, Orden de No Reanimar (ONR), RSI, Código de EE. UU.",
    category: "Specialized Register",
  },
  {
    abbr: "N. (LATIN)",
    nameEng: "Latin Term (Legal/Medical)",
    nameSpa: "Término en Latín (Jurídico/Médico)",
    descEng: "A classical Latin term preserved directly in US jurisprudence or biomedical nomenclature.",
    descSpa: "Término en latín clásico conservado en la jurisprudencia angloamericana o nomenclatura biomédica.",
    exampleEng: "Habeas Corpus, Subpoena duces tecum, Mens Rea, Pro Se, Ex Post Facto",
    exampleSpa: "Habeas corpus, Citación con requerimiento, Dolo/intención criminal, Por derecho propio",
    category: "Specialized Register",
  },
];

export const PosLegendModal: React.FC<PosLegendModalProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-surface-container-lowest w-full max-w-3xl rounded-3xl shadow-2xl border border-outline-variant/30 flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-outline-variant/20 flex items-center justify-between gap-3 bg-surface-container-low/90">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-primary/10 text-primary rounded-2xl">
              <span className="material-symbols-outlined text-[22px]">menu_book</span>
            </span>
            <div>
              <h3 className="font-bold text-lg text-on-surface">
                {language === "es" ? "Leyenda Gramatical y Abreviaturas" : "Grammar & Part of Speech (POS) Legend"}
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {language === "es"
                  ? "Guía de clasificación morfosintáctica para términos bilingües de la plataforma."
                  : "Morphesyntactic classification reference guide for platform terms."}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer"
            title="Close"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Legend Table/List */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {POS_ENTRIES.map((item, idx) => (
              <div
                key={idx}
                className="bg-surface-container-low/60 border border-outline-variant/25 rounded-2xl p-4 flex flex-col gap-2 hover:border-outline-variant/60 transition-colors shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20">
                    {item.abbr}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant/80 tracking-wider">
                    {language === "es" ? item.nameSpa : item.nameEng}
                  </span>
                </div>

                <p className="text-xs text-on-surface leading-relaxed">
                  {language === "es" ? item.descSpa : item.descEng}
                </p>

                <div className="mt-1 pt-2 border-t border-outline-variant/15 flex flex-col gap-0.5">
                  <span className="text-[10px] font-bold text-secondary uppercase">
                    {language === "es" ? "Ejemplos:" : "Examples:"}
                  </span>
                  <p className="text-[11px] text-on-surface-variant italic font-glossary-text">
                    {language === "es" ? item.exampleSpa : item.exampleEng}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-outline-variant/20 bg-surface-container-low/80 flex items-center justify-between">
          <span className="text-xs text-on-surface-variant">
            {language === "es"
              ? "Usa estas abreviaturas en tu archivo CSV o al registrar nuevos términos oficiales."
              : "Use these standard codes when importing CSV files or creating official terminology."}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer shadow-xs"
          >
            {language === "es" ? "Entendido" : "Got it"}
          </button>
        </div>
      </div>
    </div>
  );
};
