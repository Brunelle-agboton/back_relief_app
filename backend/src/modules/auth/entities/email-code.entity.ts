import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';

export enum EmailCodePurpose {
  VERIFY_EMAIL = 'verify_email',
  RESET_PASSWORD = 'reset_password',
}

/**
 * Code à usage unique envoyé par e-mail. Une seule ligne par compte et par
 * usage : un nouveau code remplace le précédent, et la ligne survit à la
 * consommation du code pour porter les compteurs d'envoi.
 */
@Entity('email_code')
@Unique(['userId', 'purpose'])
export class EmailCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 32 })
  purpose: EmailCodePurpose;

  /** Empreinte HMAC du code, jamais le code ; `null` une fois consommé. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  codeHash: string | null;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  /** Essais de saisie du code courant. */
  @Column({ default: 0 })
  attempts: number;

  @Column({ type: 'timestamptz' })
  lastSentAt: Date;

  /** Début de la fenêtre de 24 h sur laquelle porte `sentCount`. */
  @Column({ type: 'timestamptz' })
  windowStartedAt: Date;

  @Column({ default: 1 })
  sentCount: number;
}
