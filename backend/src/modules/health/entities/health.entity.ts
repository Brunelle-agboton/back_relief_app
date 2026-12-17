import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import type { PainMoment } from '../pain-moments';

@Entity()
export class PainRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.painRecord, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  painLocation: string;

  @Column()
  painLevel: number;

  @Column({ type: 'varchar', length: 255, nullable: true, default: null })
  painDescription: string | null;

  /**
   * Moment de la douleur par rapport à la séance — « avant », « pendant »,
   * « apres ». Nul pour tous les relevés antérieurs à ce champ : l'absence
   * d'information est distincte d'un moment choisi.
   */
  @Column({ type: 'varchar', length: 16, nullable: true, default: null })
  painMoment: PainMoment | null;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  recordedAt: Date;
}

@Entity()
export class HydrationRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.hydrationRecord, {
    onDelete: 'CASCADE',
  })
  user: User;

  @Column() bottleSize: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  recordedAt: Date;
}
