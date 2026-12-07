import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CourseService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private extractYoutubeId(url: string | null): string | undefined {
    if (!url) return undefined;
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : undefined;
  }

  private formatDuration(seconds: number | null): string {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  private transformCourse(course: any, userId?: string) {
    const isEnrolled = userId ? course.enrollments?.length > 0 : false;

    // Progress calculation
    const allLessons = course.modules?.flatMap((m: any) => m.lessons) || [];
    const totalLessons = allLessons.length;
    const completedLessons = allLessons.filter(
      (l: any) => l.progress?.length > 0 && l.progress[0].isCompleted,
    );
    const progress =
      totalLessons > 0
        ? Math.round((completedLessons.length / totalLessons) * 100)
        : 0;

    const interactedLessons = allLessons
      .filter((l: any) => l.progress?.length > 0)
      .sort((a: any, b: any) => {
        const dateA = new Date(a.progress[0].updatedAt).getTime();
        const dateB = new Date(b.progress[0].updatedAt).getTime();
        return dateB - dateA;
      });

    const lastLessonTitle =
      interactedLessons.length > 0
        ? interactedLessons[0].title
        : allLessons[0]?.title || 'Começar curso';

    const lastLessonId =
      interactedLessons.length > 0
        ? interactedLessons[0].id
        : allLessons[0]?.id || undefined;

    const lastAccessedAt =
      interactedLessons.length > 0
        ? interactedLessons[0].progress[0].updatedAt
        : undefined;

    const userEnrollment = userId ? course.enrollments?.[0] : undefined;
    const pinnedAt = userEnrollment?.pinnedAt ?? null;

    return {
      ...course,
      isEnrolled,
      isPinned: Boolean(pinnedAt),
      pinnedAt,
      instructor: course.instructor?.name || 'Instrutor',
      categoryName: course.category?.name || 'Geral',
      students: course._count?.enrollments || 0,
      views: 0,
      progress: isEnrolled ? progress : 0,
      lastLesson: isEnrolled ? lastLessonTitle : undefined,
      lastLessonId: isEnrolled ? lastLessonId : undefined,
      lastAccessedAt: isEnrolled ? lastAccessedAt : undefined,
      modules:
        course.modules?.map((mod: any) => ({
          ...mod,
          lessons: mod.lessons?.map((less: any) => ({
            ...less,
            completed:
              less.progress?.length > 0 && less.progress[0].isCompleted,
            quizAnswers: less.progress?.[0]?.quizAnswers,
            youtubeId: this.extractYoutubeId(less.videoUrl),
            duration: this.formatDuration(less.duration),
            description: less.description,
            quiz: less.quizzes?.[0],
            materials: less.materials,
            allowSeeking: less.allowSeeking,
          })),
        })) || [],
    };
  }

  async findAdminCourses(locationId?: string) {
    // If locationId is provided, we restrict to that location OR global courses.
    // If not (Super Admin), we show everything.
    const where = locationId
      ? {
          OR: [{ locationId }, { isGlobal: true }],
        }
      : {};
    const courses = await this.prisma.course.findMany({
      where,
      include: {
        location: true,
        category: true,
        _count: {
          select: {
            enrollments: {
              where: { user: { role: 'STUDENT' } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return courses.map((course) => ({
      ...course,
      status: course.isPublished ? 'Publicado' : 'Privado',
      globalStatus: course.isGlobal ? 'Global' : 'Local',
      students: course._count?.enrollments || 0,
      category: course.category?.name || 'Sem categoria',
      locationName: course.isGlobal
        ? 'Global'
        : course.location?.name || 'Não definida',
    }));
  }

  async findByInstructor(instructorId: string, role?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: instructorId },
      include: { assignedAreas: true },
    });
    const isSuperAdmin = role === 'SUPER_ADMIN';
    const isAdmin = role === 'ADMIN';

    let where: any = {};

    if (isSuperAdmin) {
      where = {};
    } else if (isAdmin) {
      // Unit Admin sees everything in their unit OR global courses
      where.OR = [{ locationId: user?.locationId }, { isGlobal: true }];
    } else {
      // Instructor sees:
      // 1. Their own courses
      // 2. Courses in their locality AND in their assigned areas
      // 3. Global courses in their assigned areas
      const areaIds = user?.assignedAreas.map((a) => a.categoryId) || [];

      where.OR = [
        { instructorId: instructorId },
        {
          locationId: user?.locationId,
          categoryId: { in: areaIds },
        },
        {
          isGlobal: true,
          categoryId: { in: areaIds },
        },
      ];
    }

    const courses = await this.prisma.course.findMany({
      where,
      include: {
        category: true,
        instructor: {
          select: { name: true },
        },
        _count: {
          select: {
            enrollments: {
              where: { user: { role: 'STUDENT' } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return courses.map((course) => ({
      ...course,
      status: course.isPublished ? 'Publicado' : 'Privado',
      isGlobal: course.isGlobal,
      students: course._count?.enrollments || 0,
      categoryName: course.category?.name || 'Sem categoria',
      instructorName: course.instructor?.name || 'Instrutor',
    }));
  }

  async findEnrolled(userId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          include: {
            category: true,
            instructor: true,
            enrollments: { where: { userId } },
            _count: {
              select: {
                enrollments: {
                  where: { user: { role: 'STUDENT' } },
                },
              },
            },
            modules: {
              orderBy: { order: 'asc' },
              include: {
                lessons: {
                  orderBy: { order: 'asc' },
                  include: {
                    progress: { where: { userId } },
                  },
                },
              },
            },
          },
        },
      },
    });

    return enrollments.map((en) => this.transformCourse(en.course, userId));
  }

  async findAll(userId?: string) {
    const where: any = { isPublished: true };

    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          turmas: { include: { areas: true } },
          studentAreas: true,
        },
      });

      if (user && user.role !== 'SUPER_ADMIN') {
        // Visibility restriction: Match location OR mark as Global
        where.AND = [
          {
            OR: [{ locationId: user.locationId }, { isGlobal: true }],
          },
        ];

        if (user.role === 'STUDENT') {
          const areaIds = Array.from(
            new Set([
              ...user.turmas.flatMap((t) => t.areas.map((a) => a.categoryId)),
              ...user.studentAreas.map((a) => a.categoryId),
            ]),
          );

          where.categoryId = { in: areaIds };
        } else if (user.role === 'INSTRUCTOR') {
          const instructorAreas = await this.prisma.instructorArea.findMany({
            where: { userId },
            select: { categoryId: true },
          });
          where.categoryId = { in: instructorAreas.map((a) => a.categoryId) };
        }
      }
    }

    const courses = await this.prisma.course.findMany({
      where,
      include: {
        category: true,
        instructor: true,
        enrollments: userId ? { where: { userId } } : undefined,
        _count: {
          select: {
            enrollments: {
              where: { user: { role: 'STUDENT' } },
            },
          },
        },
        modules: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
              include: {
                progress: userId ? { where: { userId } } : undefined,
              },
            },
          },
        },
      },
    });

    return courses.map((course) => this.transformCourse(course, userId));
  }

  async findOne(id: string, userId?: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        category: true,
        instructor: true,
        enrollments: userId ? { where: { userId } } : undefined,
        _count: {
          select: {
            enrollments: {
              where: { user: { role: 'STUDENT' } },
            },
          },
        },
      },
    });

    if (!course) return null;

    const modules = await this.prisma.module.findMany({
      where: { courseId: id },
      orderBy: { order: 'asc' },
      include: {
        lessons: {
          orderBy: { order: 'asc' },
          include: {
            progress: userId ? { where: { userId } } : undefined,
            quizzes: {
              include: {
                questions: {
                  include: { options: true },
                  orderBy: { order: 'asc' },
                },
              },
            },
            materials: true,
          },
        },
      },
    });

    (course as any).modules = modules;
    return this.transformCourse(course, userId);
  }

  async create(data: any) {
    const { modules, ...courseData } = data;

    const validFields = [
      'title',
      'description',
      'thumbnail',
      'isPublished',
      'isGlobal',
      'instructorId',
      'categoryId',
      'locationId',
    ];
    const filteredData: any = {};
    validFields.forEach((field) => {
      if (data[field] !== undefined) {
        filteredData[field] = data[field];
      }
    });

    // Use the inherited locationId from instructor if no locationId was provided
    let finalLocationId = courseData.locationId;
    if (!finalLocationId && courseData.instructorId) {
      const instructor = await this.prisma.user.findUnique({
        where: { id: courseData.instructorId },
        select: { locationId: true },
      });
      finalLocationId = instructor?.locationId;
    }

    if (finalLocationId) {
      filteredData.locationId = finalLocationId;
    }

    const course = await this.prisma.course.create({
      data: filteredData,
    });

    if (modules && Array.isArray(modules)) {
      for (let i = 0; i < modules.length; i++) {
        const mod = modules[i];
        await this.prisma.module.create({
          data: {
            title: mod.title,
            order: i,
            courseId: course.id,
            lessons: {
              create: (mod.lessons || []).map((less: any, lIdx: number) => ({
                title: less.title,
                contentType: less.contentType || 'VIDEO',
                content: less.content,
                videoUrl: less.youtubeId
                  ? `https://youtube.com/watch?v=${less.youtubeId}`
                  : less.videoUrl,
                pdfUrl: less.pdfUrl,
                description: less.description,
                duration: typeof less.duration === 'number' ? less.duration : 0,
                deadline: less.deadline ? new Date(less.deadline) : null,
                order: lIdx,
                allowSeeking: !!less.allowSeeking,
                allowPdfDownload: less.allowPdfDownload !== false,
                quizzes: less.quiz
                  ? {
                      create: {
                        title: less.quiz.title || 'Mini Teste',
                        description: less.quiz.description,
                        questions: {
                          create: (less.quiz.questions || []).map(
                            (q: any, qIdx: number) => ({
                              text: q.text,
                              explanation: q.explanation || null,
                              order: qIdx,
                              options: {
                                create: (q.options || []).map((o: any) => ({
                                  text: o.text,
                                  isCorrect: o.isCorrect,
                                })),
                              },
                            }),
                          ),
                        },
                      },
                    }
                  : undefined,
                materials: {
                  create: (less.materials || []).map((m: any) => ({
                    name: m.name,
                    url: m.url,
                    type: m.type,
                    size: m.size || '0',
                  })),
                },
              })),
            },
          },
        });
      }
    }

    await this.audit.log(
      'Criação de Curso',
      course.title,
      course.id,
      course.instructorId,
    );
    return this.findOne(course.id);
  }

  async update(id: string, data: any, actorId?: string) {
    const { modules, ...courseData } = data;
    const validFields = [
      'title',
      'description',
      'thumbnail',
      'isPublished',
      'isGlobal',
      'categoryId',
      'locationId',
      'instructorId',
    ];
    const filteredUpdateData: any = {};

    validFields.forEach((field) => {
      if (courseData[field] !== undefined) {
        filteredUpdateData[field] = courseData[field];
      }
    });

    if (Object.keys(filteredUpdateData).length > 0) {
      await this.prisma.course.update({
        where: { id },
        data: filteredUpdateData,
      });
    }

    if (modules) {
      const incomingModuleIds = modules.map((m: any) => m.id).filter(Boolean);
      const existingLessonIds: string[] = [];
      const existingLessonUpdates: Promise<any>[] = [];
      const existingLessonQuizzes: { lessonId: string; quiz: any }[] = [];
      const existingLessonMaterials: any[] = [];
      const moduleLessonDeletePromises: Promise<any>[] = [];
      const moduleUpdatePromises: Promise<any>[] = [];

      for (let i = 0; i < modules.length; i++) {
        const mod = modules[i];
        const lessons = mod.lessons || [];

        if (mod.id) {
          moduleUpdatePromises.push(
            this.prisma.module.update({
              where: { id: mod.id },
              data: { title: mod.title, order: i },
            }),
          );

          const incomingLessonIds = lessons
            .map((l: any) => l.id)
            .filter(Boolean);

          moduleLessonDeletePromises.push(
            this.prisma.lesson.deleteMany({
              where: {
                moduleId: mod.id,
                id: { notIn: incomingLessonIds },
              },
            }),
          );
        }

        for (let lIdx = 0; lIdx < lessons.length; lIdx++) {
          const less = lessons[lIdx];
          if (less.id) {
            existingLessonIds.push(less.id);
            existingLessonUpdates.push(
              this.prisma.lesson.update({
                where: { id: less.id },
                data: this.buildLessonData(less, lIdx),
              }),
            );

            if (less.quiz) {
              existingLessonQuizzes.push({
                lessonId: less.id,
                quiz: less.quiz,
              });
            }

            if (less.materials && less.materials.length > 0) {
              for (const m of less.materials) {
                existingLessonMaterials.push({
                  name: m.name,
                  url: m.url,
                  type: m.type,
                  size: m.size || '0',
                  lessonId: less.id,
                });
              }
            }
          }
        }
      }

      // 1. Remover módulos/aulas excluídos, limpar quizzes/materiais antigos e atualizar módulos/aulas existentes em paralelo
      const phaseB: Promise<any>[] = [
        this.prisma.module.deleteMany({
          where: {
            courseId: id,
            id: { notIn: incomingModuleIds },
          },
        }),
        ...moduleUpdatePromises,
        ...moduleLessonDeletePromises,
        ...existingLessonUpdates,
      ];

      if (existingLessonIds.length > 0) {
        phaseB.push(
          this.prisma.quiz.deleteMany({
            where: { lessonId: { in: existingLessonIds } },
          }),
          this.prisma.material.deleteMany({
            where: { lessonId: { in: existingLessonIds } },
          }),
        );
      }

      await Promise.all(phaseB);

      // 2. Criar novos módulos em paralelo para obter seus IDs (após module.deleteMany)
      const resolvedModuleIds = new Array<string>(modules.length);
      const moduleCreateEntries: { index: number; promise: Promise<any> }[] =
        [];

      for (let i = 0; i < modules.length; i++) {
        const mod = modules[i];
        if (mod.id) {
          resolvedModuleIds[i] = mod.id;
        } else {
          moduleCreateEntries.push({
            index: i,
            promise: this.prisma.module.create({
              data: {
                title: mod.title,
                order: i,
                courseId: id,
              },
            }),
          });
        }
      }

      if (moduleCreateEntries.length > 0) {
        const createdModules = await Promise.all(
          moduleCreateEntries.map((entry) => entry.promise),
        );
        createdModules.forEach((newMod, idx) => {
          resolvedModuleIds[moduleCreateEntries[idx].index] = newMod.id;
        });
      }

      // 3. Criar novos quizzes/materiais de aulas existentes e criar novas aulas em paralelo
      const phaseD: Promise<any>[] = [];

      if (existingLessonMaterials.length > 0) {
        phaseD.push(
          this.prisma.material.createMany({
            data: existingLessonMaterials,
          }),
        );
      }

      for (const { lessonId, quiz } of existingLessonQuizzes) {
        phaseD.push(
          this.prisma.quiz.create({
            data: {
              ...this.buildQuizCreateData(quiz),
              lessonId,
            },
          }),
        );
      }

      for (let i = 0; i < modules.length; i++) {
        const moduleId = resolvedModuleIds[i];
        const lessons = modules[i].lessons || [];
        for (let lIdx = 0; lIdx < lessons.length; lIdx++) {
          const less = lessons[lIdx];
          if (!less.id) {
            phaseD.push(
              this.prisma.lesson.create({
                data: {
                  ...this.buildLessonData(less, lIdx),
                  moduleId,
                  quizzes: less.quiz
                    ? { create: this.buildQuizCreateData(less.quiz) }
                    : undefined,
                  materials: {
                    create: (less.materials || []).map((m: any) => ({
                      name: m.name,
                      url: m.url,
                      type: m.type,
                      size: m.size || '0',
                    })),
                  },
                },
              }),
            );
          }
        }
      }

      if (phaseD.length > 0) {
        await Promise.all(phaseD);
      }
    }

    await this.audit.log(
      'Atualização de Curso',
      courseData.title ?? id,
      id,
      actorId,
    );
    return this.findOne(id);
  }

  private buildLessonData(less: any, order: number) {
    return {
      title: less.title,
      contentType: less.contentType || 'VIDEO',
      content: less.content,
      videoUrl: less.youtubeId
        ? `https://youtube.com/watch?v=${less.youtubeId}`
        : less.videoUrl,
      pdfUrl: less.pdfUrl,
      duration: typeof less.duration === 'number' ? less.duration : 0,
      description: less.description,
      deadline: less.deadline ? new Date(less.deadline) : null,
      order,
      allowSeeking: !!less.allowSeeking,
      allowPdfDownload: less.allowPdfDownload !== false,
    };
  }

  private buildQuizCreateData(quiz: any) {
    return {
      title: quiz.title || 'Mini Teste',
      description: quiz.description,
      questions: {
        create: (quiz.questions || []).map((q: any, qIdx: number) => ({
          text: q.text,
          explanation: q.explanation || null,
          order: qIdx,
          options: {
            create: (q.options || []).map((o: any) => ({
              text: o.text,
              isCorrect: o.isCorrect,
            })),
          },
        })),
      },
    };
  }

  async getCourseStudentProgress(
    courseId: string,
    studentId: string,
    instructorId: string,
    role?: string,
  ) {
    const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        instructorId: true,
        locationId: true,
        categoryId: true,
        isGlobal: true,
      },
    });

    if (!course)
      throw new HttpException('Curso não encontrado', HttpStatus.NOT_FOUND);

    if (!isAdmin) {
      const isOwner = course.instructorId === instructorId;

      // Check area/location access
      const instructor = await this.prisma.user.findUnique({
        where: { id: instructorId },
        include: { assignedAreas: true },
      });
      const areaIds = instructor?.assignedAreas.map((a) => a.categoryId) || [];
      const hasAreaAccess = areaIds.includes(course.categoryId as string);
      const hasLocationAccess =
        course.isGlobal || course.locationId === instructor?.locationId;

      if (!isOwner && !(hasAreaAccess && hasLocationAccess)) {
        throw new HttpException('Acesso negado', HttpStatus.FORBIDDEN);
      }
    }

    const modules = await this.prisma.module.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: {
        lessons: {
          orderBy: { order: 'asc' },
          include: {
            progress: { where: { userId: studentId } },
            quizzes: true,
          },
        },
      },
    });

    return modules.map((mod) => ({
      id: mod.id,
      title: mod.title,
      lessons: mod.lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        contentType: lesson.contentType,
        videoUrl: lesson.videoUrl,
        youtubeId: lesson.videoUrl?.includes('youtube.com')
          ? lesson.videoUrl.split('v=')[1]?.split('&')[0]
          : null,
        isCompleted:
          lesson.progress.length > 0 && lesson.progress[0].isCompleted,
        completedAt:
          lesson.progress.length > 0 ? lesson.progress[0].updatedAt : null,
        hasQuiz: lesson.quizzes.length > 0,
      })),
    }));
  }

  async findStudentsByCourse(
    courseId: string,
    instructorId: string,
    role?: string,
  ) {
    const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        instructorId: true,
        locationId: true,
        categoryId: true,
        isGlobal: true,
      },
    });

    if (!course)
      throw new HttpException('Curso não encontrado', HttpStatus.NOT_FOUND);

    if (!isAdmin) {
      const isOwner = course.instructorId === instructorId;

      // Check area/location access
      const instructor = await this.prisma.user.findUnique({
        where: { id: instructorId },
        include: { assignedAreas: true },
      });
      const areaIds = instructor?.assignedAreas.map((a) => a.categoryId) || [];
      const hasAreaAccess = areaIds.includes(course.categoryId as string);
      const hasLocationAccess =
        course.isGlobal || course.locationId === instructor?.locationId;

      if (!isOwner && !(hasAreaAccess && hasLocationAccess)) {
        throw new HttpException('Acesso negado', HttpStatus.FORBIDDEN);
      }
    }

    const enrollments = await this.prisma.enrollment.findMany({
      where: {
        courseId,
        user: { role: 'STUDENT' },
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });

    return enrollments.map((en) => ({
      id: en.user.id,
      name: en.user.name,
      email: en.user.email,
      avatarUrl: en.user.avatarUrl,
      enrolledAt: en.enrolledAt,
    }));
  }

  async getLessonStudentsProgress(
    courseId: string,
    lessonId: string,
    instructorId: string,
    role?: string,
  ) {
    const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        instructorId: true,
        locationId: true,
        categoryId: true,
        isGlobal: true,
      },
    });

    if (!course)
      throw new HttpException('Curso não encontrado', HttpStatus.NOT_FOUND);

    if (!isAdmin) {
      const isOwner = course.instructorId === instructorId;

      // Check area/location access
      const instructor = await this.prisma.user.findUnique({
        where: { id: instructorId },
        include: { assignedAreas: true },
      });
      const areaIds = instructor?.assignedAreas.map((a) => a.categoryId) || [];
      const hasAreaAccess = areaIds.includes(course.categoryId as string);
      const hasLocationAccess =
        course.isGlobal || course.locationId === instructor?.locationId;

      if (!isOwner && !(hasAreaAccess && hasLocationAccess)) {
        throw new HttpException('Acesso negado', HttpStatus.FORBIDDEN);
      }
    }

    const enrollments = await this.prisma.enrollment.findMany({
      where: {
        courseId,
        user: { role: 'STUDENT' },
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    const progresses = await this.prisma.progress.findMany({
      where: {
        lessonId,
        userId: { in: enrollments.map((e) => e.userId) },
      },
    });

    const progressMap = new Map(progresses.map((p) => [p.userId, p]));

    return enrollments.map((en) => {
      const prog: any = progressMap.get(en.userId);
      return {
        id: en.user.id,
        name: en.user.name,
        email: en.user.email,
        avatarUrl: en.user.avatarUrl,
        status: prog?.isCompleted ? 'COMPLETED' : 'PENDING',
        completedAt: prog?.isCompleted ? prog.updatedAt : null,
      };
    });
  }

  async togglePinCourse(courseId: string, userId: string, pinned?: boolean) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
      select: { id: true, pinnedAt: true },
    });

    if (!enrollment) {
      throw new HttpException(
        'Matrícula não encontrada para este curso',
        HttpStatus.NOT_FOUND,
      );
    }

    const nextPinned = pinned !== undefined ? pinned : !enrollment.pinnedAt;
    const updated = await this.prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { pinnedAt: nextPinned ? new Date() : null },
      select: { courseId: true, pinnedAt: true },
    });

    return {
      courseId: updated.courseId,
      isPinned: Boolean(updated.pinnedAt),
      pinnedAt: updated.pinnedAt,
    };
  }

  async delete(id: string, actorId?: string) {
    const deletedCourse = await this.prisma.course.delete({ where: { id } });
    await this.audit.log('Exclusão de Curso', deletedCourse.title, id, actorId);
    return deletedCourse;
  }
}
