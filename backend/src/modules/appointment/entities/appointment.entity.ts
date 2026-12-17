import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { PractitionerProfile } from '../../practitioner_profile/entities/practitioner_profile.entity';

export enum AppointmentStatus {
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  // Le rendez-vous appartient au patient : il disparaît avec son compte.
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patient_id' })
  patient: User;

  // Le compte d'un praticien peut être supprimé sans effacer l'historique du
  // patient : le rendez-vous reste, sans praticien rattaché.
  @ManyToOne(() => PractitionerProfile, (profile) => profile.appointments, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'practitioner_id' })
  practitionerProfile: PractitionerProfile;

  @Column({ type: 'timestamp with time zone' })
  start_at: Date;

  @Column({ type: 'timestamp with time zone' })
  end_at: Date;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.CONFIRMED,
  })
  status: AppointmentStatus;

  @Column({ nullable: true })
  meeting_url: string;

  @Column({ type: 'jsonb', nullable: true })
  meeting_meta: object;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string;

  // Simple trace de l'auteur de l'annulation : elle ne doit pas empêcher la
  // suppression de ce compte.
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'cancelled_by' })
  cancelled_by: User;

  @Column({ type: 'uuid', nullable: true })
  cancelled_byId: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
